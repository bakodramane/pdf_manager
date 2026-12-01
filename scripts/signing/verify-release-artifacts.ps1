<#
.SYNOPSIS
  Verify the complete Windows release set of PDF Manager before publication.

.DESCRIPTION
  Fails closed unless -Directory contains exactly the two expected final
  executables for -Version and the signing -Mode, and:
    * both carry ProductName "PDF Manager" and ProductVersion = -Version;
    * both pass scripts/signing/verify-signatures.ps1 in the same mode;
    * both embed exactly the pinned non-proprietary ffmpeg.dll
      (scripts/ffmpeg-alternate.json);
    * (deep inspection, 7-Zip) each contains exactly one app package whose
      "PDF Manager.exe" passes the same mode, the Setup also contains the
      uninstaller, and the Setup and portable embed the identical app
      executable;
    * a JSON report with SHA-256 digests is written when -ReportPath is set.

  Deep inspection is mandatory in Test and Production modes. In Unsigned
  mode it runs when 7-Zip is available and only warns when an embedded file
  cannot be located, so development CI documents the real structure.

.EXAMPLE
  pwsh scripts/signing/verify-release-artifacts.ps1 -Directory release -Version 0.2.0-beta.1 -Mode Unsigned -UnsignedSuffix ''
.EXAMPLE
  pwsh scripts/signing/verify-release-artifacts.ps1 -Directory final -Version 0.3.0 -Mode Production -ReportPath evidence.json
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Directory,
  [Parameter(Mandatory = $true)][string]$Version,
  [Parameter(Mandatory = $true)][ValidateSet('Unsigned', 'Test', 'Production')][string]$Mode,
  [string]$UnsignedSuffix = '-UNSIGNED',
  [string]$NamePrefix = 'PDF Manager-',
  [string]$ExpectedPublisher = $env:PDFM_EXPECTED_PUBLISHER,
  [string]$SevenZip = '',
  [string]$ReportPath = '',
  # Pinned non-proprietary FFmpeg build (docs/decisions/ADR-001-ffmpeg-codec-compliance.md).
  [string]$FfmpegPin = (Join-Path $PSScriptRoot '..\ffmpeg-alternate.json')
)

Set-StrictMode -Version 3.0
$ErrorActionPreference = 'Stop'
$verifier = Join-Path $PSScriptRoot 'verify-signatures.ps1'
$ffmpeg = Get-Content -LiteralPath $FfmpegPin -Raw | ConvertFrom-Json
if ($ffmpeg.dllSha256 -notmatch '^[a-f0-9]{64}$') { throw "Invalid FFmpeg pin: $FfmpegPin" }

if ($Version -notmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z]+([.-][0-9A-Za-z]+)*)?$') {
  throw "Invalid version '$Version'."
}
if ($Mode -ne 'Unsigned' -and $UnsignedSuffix -ne '-UNSIGNED') { throw '-UnsignedSuffix applies to Unsigned mode only.' }
$suffix = if ($Mode -eq 'Unsigned') { $UnsignedSuffix } else { '' }
$expected = [ordered]@{
  Setup    = "$NamePrefix$Version-Setup$suffix.exe"
  Portable = "$NamePrefix$Version-portable$suffix.exe"
}

# 1. Exact inventory: no missing, extra or nested files.
$root = (Resolve-Path -LiteralPath $Directory).Path
$entries = @(Get-ChildItem -LiteralPath $root -Force)
$names = @($entries | ForEach-Object { $_.Name } | Sort-Object)
$wanted = @($expected.Values | Sort-Object)
if (($names -join '|') -cne ($wanted -join '|')) {
  throw "Unexpected release inventory in ${root}: [$($names -join ', ')]; expected [$($wanted -join ', ')]."
}
foreach ($entry in $entries) {
  if ($entry.PSIsContainer -or $entry.Length -le 0) { throw "Not a non-empty regular file: $($entry.FullName)" }
}

# 2. Version consistency from the PE version resources written by electron-builder.
foreach ($name in $expected.Values) {
  $info = (Get-Item -LiteralPath (Join-Path $root $name)).VersionInfo
  if ($info.ProductName -cne 'PDF Manager') { throw "${name}: ProductName is '$($info.ProductName)', expected 'PDF Manager'." }
  if ($info.ProductVersion -cne $Version) { throw "${name}: ProductVersion is '$($info.ProductVersion)', expected '$Version'." }
}

# 3. Outer signatures.
$outerReport = Join-Path ([System.IO.Path]::GetTempPath()) ("pdfm-outer-" + [guid]::NewGuid() + '.json')
& $verifier -Path @($expected.Values | ForEach-Object { Join-Path $root $_ }) -Mode $Mode -ExpectedPublisher $ExpectedPublisher -ReportPath $outerReport

# 4. Deep inspection of embedded executables.
function Find-SevenZip([string]$Preferred) {
  foreach ($candidate in @($Preferred, (Join-Path $env:ProgramFiles '7-Zip\7z.exe'))) {
    if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) { return $candidate }
  }
  $command = Get-Command 7z.exe -ErrorAction SilentlyContinue
  if ($command) { return $command.Source }
  return ''
}

function Expand-With7Zip([string]$Tool, [string]$Archive, [string]$Destination) {
  New-Item -ItemType Directory -Path $Destination | Out-Null
  $previous = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $log = & $Tool x -y "-o$Destination" $Archive 2>&1 | Out-String
    $code = $LASTEXITCODE
  } finally { $ErrorActionPreference = $previous }
  if ($code -ne 0) { throw "7-Zip could not extract ${Archive} (exit $code): $log" }
}

$deep = [ordered]@{}
$sevenZip = Find-SevenZip $SevenZip
$strict = $Mode -ne 'Unsigned'
if (-not $sevenZip) {
  if ($strict) { throw 'Deep inspection requires 7-Zip (7z.exe) in Test and Production modes.' }
  Write-Output '::warning::7-Zip not found; embedded executables were not inspected.'
} else {
  $work = Join-Path ([System.IO.Path]::GetTempPath()) ("pdfm-deep-" + [guid]::NewGuid())
  New-Item -ItemType Directory -Path $work | Out-Null
  try {
    $appHashes = @{}
    foreach ($kind in $expected.Keys) {
      $outer = Join-Path $work $kind
      Expand-With7Zip $sevenZip (Join-Path $root $expected[$kind]) $outer
      $packages = @(Get-ChildItem -LiteralPath $outer -Recurse -File -Filter 'app-*.7z')
      if ($packages.Count -ne 1) {
        $listing = (Get-ChildItem -LiteralPath $outer -Recurse -File | ForEach-Object { $_.FullName.Substring($outer.Length) }) -join ', '
        $message = "$($expected[$kind]): expected exactly one embedded app package, found $($packages.Count). Contents: $listing"
        if ($strict) { throw $message } else { Write-Output "::warning::$message"; continue }
      }
      $app = Join-Path $work "$kind-app"
      Expand-With7Zip $sevenZip $packages[0].FullName $app
      $appExe = Join-Path $app 'PDF Manager.exe'
      if (-not (Test-Path -LiteralPath $appExe -PathType Leaf)) { throw "$($expected[$kind]): embedded 'PDF Manager.exe' is missing." }
      $appHashes[$kind] = (Get-FileHash -Algorithm SHA256 -LiteralPath $appExe).Hash.ToLowerInvariant()
      # Both editions must embed Electron's pinned non-proprietary ffmpeg.dll (never the default build).
      $ffmpegDll = Join-Path $app 'ffmpeg.dll'
      if (-not (Test-Path -LiteralPath $ffmpegDll -PathType Leaf)) { throw "$($expected[$kind]): embedded ffmpeg.dll is missing." }
      $ffmpegSha = (Get-FileHash -Algorithm SHA256 -LiteralPath $ffmpegDll).Hash.ToLowerInvariant()
      if ($ffmpegSha -eq $ffmpeg.replacedDllSha256) { throw "$($expected[$kind]): embeds Electron's DEFAULT ffmpeg.dll (proprietary codecs)." }
      if ($ffmpegSha -ne $ffmpeg.dllSha256) { throw "$($expected[$kind]): ffmpeg.dll SHA-256 $ffmpegSha is not the pinned alternate build $($ffmpeg.dllSha256)." }
      $targets = @($appExe)
      $elevate = @(Get-ChildItem -LiteralPath $app -Recurse -File -Filter 'elevate.exe')
      $uninstallers = @(Get-ChildItem -LiteralPath $outer -Recurse -File | Where-Object { $_.Name -match '(^Uninstall PDF Manager\.exe$|__uninstaller\.exe$)' })
      if ($kind -eq 'Setup') {
        if ($uninstallers.Count -eq 1) { $targets += $uninstallers[0].FullName }
        else {
          $message = "$($expected[$kind]): expected exactly one embedded uninstaller, found $($uninstallers.Count)."
          if ($strict) { throw $message } else { Write-Output "::warning::$message" }
        }
      }
      $report = Join-Path $work "$kind-report.json"
      # Inner project executables plus upstream DLLs (upstream signatures must be preserved).
      $upstream = @(Get-ChildItem -LiteralPath $app -File | Where-Object { $_.Extension -eq '.dll' } | ForEach-Object { $_.FullName })
      & $verifier -Path @($targets + $upstream) -Mode $Mode -ExpectedPublisher $ExpectedPublisher -ReportPath $report
      $deep[$kind] = [ordered]@{
        Package         = $packages[0].Name
        AppSha256       = $appHashes[$kind]
        UninstallerSeen = ($uninstallers.Count -eq 1)
        ElevateHelper   = ($elevate.Count -gt 0)
        FfmpegSha256    = $ffmpegSha
        Signatures      = (Get-Content -LiteralPath $report -Raw | ConvertFrom-Json)
      }
    }
    if ($appHashes.Count -eq 2 -and $appHashes['Setup'] -ne $appHashes['Portable']) {
      throw 'The Setup and portable editions embed different PDF Manager.exe files.'
    }
  } finally {
    Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
  }
}

# 5. Integrity evidence over the final bytes.
$digests = [ordered]@{}
foreach ($name in $expected.Values) { $digests[$name] = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $root $name)).Hash.ToLowerInvariant() }
if ($ReportPath) {
  [ordered]@{
    Version = $Version; Mode = $Mode; ExpectedPublisher = $ExpectedPublisher; Sha256 = $digests
    Outer = (Get-Content -LiteralPath $outerReport -Raw | ConvertFrom-Json); Embedded = $deep
    SourceCommit = $env:GITHUB_SHA; WorkflowRun = $(if ($env:GITHUB_RUN_ID) { "$env:GITHUB_SERVER_URL/$env:GITHUB_REPOSITORY/actions/runs/$env:GITHUB_RUN_ID" } else { '' })
  } | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath $ReportPath -Encoding utf8
}
Remove-Item -LiteralPath $outerReport -Force -ErrorAction SilentlyContinue
foreach ($name in $expected.Values) { '{0}  {1}' -f $digests[$name], $name }
"Release artefact verification passed ($Mode, $Version)."
