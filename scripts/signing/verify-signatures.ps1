<#
.SYNOPSIS
  Verify Authenticode signatures of PDF Manager Windows files (fail closed).

.DESCRIPTION
  Collects Get-AuthenticodeSignature results (and, in Test/Production mode,
  Microsoft SignTool verification) for every .exe/.dll under -Path, classifies
  each file as project-owned or upstream, and applies the mode's policy:

    Report      print only; never fails on signature state
    Unsigned    project-owned files must be NotSigned (labelled unsigned beta)
    Test        project-owned files must carry an intact signature; the chain
                may be untrusted (internal test certificate); never publishable
    Production  project-owned files must be Valid, signed by the expected
                publisher (and thumbprint allow-list, when configured) with a
                code-signing EKU, an RFC 3161 timestamp, SHA-256 digest, and
                pass `signtool verify /pa /all`

  In every mode a HashMismatch fails, and in Test/Production the known
  upstream Microsoft-signed DLL must keep its valid upstream signature.
  The expected publisher is NOT hard-coded: set PDFM_EXPECTED_PUBLISHER to the
  subject of the certificate actually issued (see docs/signing/SIGNPATH_SETUP.md).

.EXAMPLE
  pwsh scripts/signing/verify-signatures.ps1 -Path release -Mode Unsigned
.EXAMPLE
  pwsh scripts/signing/verify-signatures.ps1 -Path signed -Mode Production -ReportPath report.json
.EXAMPLE
  pwsh scripts/signing/verify-signatures.ps1 -SelfTest
#>
[CmdletBinding()]
param(
  [string[]]$Path = @(),
  [ValidateSet('Report', 'Unsigned', 'Test', 'Production')][string]$Mode = 'Report',
  [string]$ExpectedPublisher = $env:PDFM_EXPECTED_PUBLISHER,
  [string[]]$ExpectedThumbprint = @(),
  [string]$SignTool = $env:PDFM_SIGNTOOL,
  [string]$ReportPath = '',
  [switch]$SelfTest
)

Set-StrictMode -Version 3.0
$ErrorActionPreference = 'Stop'

$CodeSigningEku = '1.3.6.1.5.5.7.3.3'
$TimeStampingEku = '1.3.6.1.5.5.7.3.8'
# Upstream files that are expected to keep a valid upstream signature, keyed
# to the signer's organisation (O=). Observed in CI on Electron 45.5.0:
# 'CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US'.
$UpstreamSigned = @{ 'd3dcompiler_47.dll' = 'Microsoft Corporation' }

function Get-FileRole([string]$Name) {
  $projectPatterns = @(
    '^PDF Manager\.exe$',
    '^Uninstall PDF Manager\.exe$',
    '__uninstaller\.exe$',
    '^PDF[ -]Manager-[0-9A-Za-z.+-]+-(Setup|portable)(-UNSIGNED)?\.exe$'
  )
  foreach ($pattern in $projectPatterns) { if ($Name -match $pattern) { return 'project' } }
  return 'upstream'
}

function Get-DnField([string]$Subject, [string]$Field) {
  if ($Subject -match ('(?:^|,\s*)' + [regex]::Escape($Field) + '=("(?:[^"]|"")*"|[^,]*)')) { return $Matches[1].Trim('"').Trim() }
  return ''
}

function Get-CommonName([string]$Subject) { return Get-DnField $Subject 'CN' }

function ConvertTo-NormalizedDn([string]$Value) {
  return (($Value -split ',\s*') | ForEach-Object { $_.Trim() }) -join ', '
}

function Test-PublisherMatch([string]$Subject, [string]$Expected) {
  if ([string]::IsNullOrWhiteSpace($Expected) -or [string]::IsNullOrWhiteSpace($Subject)) { return $false }
  if ($Expected -match '=') { return (ConvertTo-NormalizedDn $Subject) -ceq (ConvertTo-NormalizedDn $Expected) }
  return (Get-CommonName $Subject) -ceq $Expected.Trim()
}

function Get-Eku($Certificate) {
  if (-not $Certificate) { return @() }
  $oids = foreach ($extension in $Certificate.Extensions) {
    if ($extension -is [System.Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]) {
      foreach ($usage in $extension.EnhancedKeyUsages) { $usage.Value }
    }
  }
  if ($null -eq $oids) { return @() }
  return @($oids)
}

function Find-SignTool([string]$Preferred) {
  if ($Preferred -and (Test-Path -LiteralPath $Preferred -PathType Leaf)) { return $Preferred }
  $onPath = Get-Command signtool.exe -ErrorAction SilentlyContinue
  if ($onPath) { return $onPath.Source }
  $kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'
  if (Test-Path -LiteralPath $kits) {
    $found = Get-ChildItem -LiteralPath $kits -Recurse -Filter signtool.exe -File -ErrorAction SilentlyContinue |
      Where-Object { $_.FullName -match '\\x64\\' } | Sort-Object FullName -Descending | Select-Object -First 1
    if ($found) { return $found.FullName }
  }
  return ''
}

function Invoke-SignToolVerify([string]$Tool, [string]$File) {
  if (-not $Tool) { return [pscustomobject]@{ Ran = $false; ExitCode = $null; Digest = ''; Output = 'signtool not found' } }
  $previous = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue' # signtool writes diagnostics to stderr; judge by exit code
    $output = & $Tool verify /pa /all /v $File 2>&1 | Out-String
    $exitCode = $LASTEXITCODE
  } finally { $ErrorActionPreference = $previous }
  $digest = ''
  if ($output -match 'Hash of file \((sha\d+)\)') { $digest = $Matches[1].ToLowerInvariant() }
  return [pscustomobject]@{ Ran = $true; ExitCode = $exitCode; Digest = $digest; Output = $output.Trim() }
}

function Get-SignatureRecord([System.IO.FileInfo]$File, [string]$Tool, [bool]$RunSignTool) {
  $signature = Get-AuthenticodeSignature -LiteralPath $File.FullName
  $signer = $signature.SignerCertificate
  $stamper = $signature.TimeStamperCertificate
  $role = Get-FileRole $File.Name
  $signtool = [pscustomobject]@{ Ran = $false; ExitCode = $null; Digest = ''; Output = '' }
  if ($RunSignTool -and $role -eq 'project' -and $signer) { $signtool = Invoke-SignToolVerify $Tool $File.FullName }
  return [pscustomobject]@{
    Name               = $File.Name
    Path               = $File.FullName
    Role               = $role
    Sha256             = (Get-FileHash -Algorithm SHA256 -LiteralPath $File.FullName).Hash.ToLowerInvariant()
    Status             = [string]$signature.Status
    StatusMessage      = [string]$signature.StatusMessage
    SignerSubject      = $(if ($signer) { $signer.Subject } else { '' })
    SignerThumbprint   = $(if ($signer) { $signer.Thumbprint.ToUpperInvariant() } else { '' })
    SignerNotAfter     = $(if ($signer) { $signer.NotAfter.ToUniversalTime().ToString('o') } else { '' })
    SignerEku          = @(Get-Eku $signer)
    TimeStamperSubject = $(if ($stamper) { $stamper.Subject } else { '' })
    TimeStamperEku     = @(Get-Eku $stamper)
    SignToolRan        = $signtool.Ran
    SignToolExitCode   = $signtool.ExitCode
    SignToolDigest     = $signtool.Digest
  }
}

# Pure policy evaluation: returns the failure messages for one record (call it as @(Test-SignatureRecord ...)).
function Test-SignatureRecord($Record, [string]$Mode, [string]$Publisher, [string[]]$Thumbprints) {
  $failures = New-Object System.Collections.Generic.List[string]
  $name = $Record.Name
  if ($Record.Status -eq 'HashMismatch') { $failures.Add("${name}: content does not match its signature (HashMismatch)") }
  if ($Mode -eq 'Report') { return $failures.ToArray() }

  if ($Record.Role -eq 'upstream') {
    if ($Mode -in @('Test', 'Production') -and $UpstreamSigned.ContainsKey($name)) {
      if ($Record.Status -ne 'Valid' -or (Get-DnField $Record.SignerSubject 'O') -cne $UpstreamSigned[$name]) {
        $failures.Add("${name}: expected the preserved upstream signature of $($UpstreamSigned[$name]) (status $($Record.Status))")
      }
    }
    return $failures.ToArray()
  }

  switch ($Mode) {
    'Unsigned' {
      if ($Record.Status -ne 'NotSigned') { $failures.Add("${name}: labelled unsigned build contains a signature (status $($Record.Status))") }
    }
    'Test' {
      if ($Record.Status -notin @('Valid', 'NotTrusted', 'UnknownError') -or -not $Record.SignerSubject) {
        $failures.Add("${name}: no intact test signature (status $($Record.Status))")
      }
    }
    'Production' {
      if ($Record.Status -ne 'Valid') { $failures.Add("${name}: signature status is $($Record.Status), expected Valid") }
      if ([string]::IsNullOrWhiteSpace($Publisher)) {
        $failures.Add("${name}: PDFM_EXPECTED_PUBLISHER is not configured; refusing to accept an arbitrary publisher")
      } elseif (-not (Test-PublisherMatch $Record.SignerSubject $Publisher)) {
        $failures.Add("${name}: unexpected certificate subject '$($Record.SignerSubject)'")
      }
      # @() guards against $null: PowerShell unrolls empty arrays returned from statements.
      $allowList = @($Thumbprints | Where-Object { $_ })
      if ($allowList.Count -gt 0 -and $Record.SignerThumbprint -notin $allowList) {
        $failures.Add("${name}: signer thumbprint $($Record.SignerThumbprint) is not in the allow-list")
      }
      if ($CodeSigningEku -notin $Record.SignerEku) { $failures.Add("${name}: signer certificate lacks the code-signing EKU") }
      if (-not $Record.TimeStamperSubject -or $TimeStampingEku -notin $Record.TimeStamperEku) {
        $failures.Add("${name}: missing or invalid RFC 3161 timestamp")
      }
      if (-not $Record.SignToolRan) { $failures.Add("${name}: signtool verification did not run (signtool not found)") }
      elseif ($Record.SignToolExitCode -ne 0) { $failures.Add("${name}: signtool verify /pa /all failed (exit $($Record.SignToolExitCode))") }
      elseif ($Record.SignToolDigest -ne 'sha256') { $failures.Add("${name}: file digest is '$($Record.SignToolDigest)', expected sha256") }
    }
  }
  return $failures.ToArray()
}

function Invoke-SelfTest {
  $good = [pscustomobject]@{
    Name = 'PDF Manager.exe'; Path = 'x'; Role = 'project'; Sha256 = ''; Status = 'Valid'; StatusMessage = ''
    SignerSubject = 'CN=Example Publisher, O=Example Publisher, C=US'; SignerThumbprint = 'AA11'; SignerNotAfter = ''
    SignerEku = @($CodeSigningEku); TimeStamperSubject = 'CN=Example TSA'; TimeStamperEku = @($TimeStampingEku)
    SignToolRan = $true; SignToolExitCode = 0; SignToolDigest = 'sha256'
  }
  function With($Changes) { $copy = $good.PSObject.Copy(); foreach ($k in $Changes.Keys) { $copy.$k = $Changes[$k] }; return $copy }
  $publisher = 'Example Publisher'
  $cases = @(
    @{ Name = 'successful production signature'; Record = $good; Mode = 'Production'; Fail = $false },
    @{ Name = 'full DN publisher match'; Record = $good; Mode = 'Production'; Fail = $false; Publisher = 'CN=Example Publisher,O=Example Publisher,C=US' },
    @{ Name = 'unexpected certificate'; Record = (With @{ SignerSubject = 'CN=Someone Else' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'publisher not configured'; Record = $good; Mode = 'Production'; Fail = $true; Publisher = '' },
    @{ Name = 'missing timestamp'; Record = (With @{ TimeStamperSubject = ''; TimeStamperEku = @() }); Mode = 'Production'; Fail = $true },
    @{ Name = 'invalid signature'; Record = (With @{ Status = 'HashMismatch' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'untrusted chain in production'; Record = (With @{ Status = 'NotTrusted' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'unsigned in production'; Record = (With @{ Status = 'NotSigned'; SignerSubject = '' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'missing code-signing EKU'; Record = (With @{ SignerEku = @('1.3.6.1.5.5.7.3.1') }); Mode = 'Production'; Fail = $true },
    @{ Name = 'SHA-1 digest'; Record = (With @{ SignToolDigest = 'sha1' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'signtool failure'; Record = (With @{ SignToolExitCode = 1 }); Mode = 'Production'; Fail = $true },
    @{ Name = 'signtool unavailable'; Record = (With @{ SignToolRan = $false }); Mode = 'Production'; Fail = $true },
    @{ Name = 'thumbprint allow-list match'; Record = $good; Mode = 'Production'; Fail = $false; Thumbprints = @('BB22', 'AA11') },
    @{ Name = 'thumbprint rotation not yet allowed'; Record = $good; Mode = 'Production'; Fail = $true; Thumbprints = @('BB22') },
    @{ Name = 'test signature with untrusted chain'; Record = (With @{ Status = 'NotTrusted' }); Mode = 'Test'; Fail = $false },
    @{ Name = 'test mode rejects tampering'; Record = (With @{ Status = 'HashMismatch' }); Mode = 'Test'; Fail = $true },
    @{ Name = 'test mode rejects unsigned'; Record = (With @{ Status = 'NotSigned'; SignerSubject = '' }); Mode = 'Test'; Fail = $true },
    @{ Name = 'unsigned beta is unsigned'; Record = (With @{ Status = 'NotSigned'; SignerSubject = '' }); Mode = 'Unsigned'; Fail = $false },
    @{ Name = 'unsigned label on a signed file'; Record = $good; Mode = 'Unsigned'; Fail = $true },
    @{ Name = 'upstream unsigned DLL ignored'; Record = (With @{ Name = 'ffmpeg.dll'; Role = 'upstream'; Status = 'NotSigned' }); Mode = 'Production'; Fail = $false },
    @{ Name = 'upstream Microsoft signature preserved'; Record = (With @{ Name = 'd3dcompiler_47.dll'; Role = 'upstream'; SignerSubject = 'CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US' }); Mode = 'Production'; Fail = $false },
    @{ Name = 'upstream DLL re-signed by another organisation'; Record = (With @{ Name = 'd3dcompiler_47.dll'; Role = 'upstream'; SignerSubject = 'CN=Microsoft Windows, O=Example Publisher' }); Mode = 'Test'; Fail = $true },
    @{ Name = 'OU is not mistaken for O'; Record = (With @{ Name = 'd3dcompiler_47.dll'; Role = 'upstream'; SignerSubject = 'CN=Microsoft Windows, OU=Microsoft Corporation, O=Other' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'upstream Microsoft signature replaced'; Record = (With @{ Name = 'd3dcompiler_47.dll'; Role = 'upstream' }); Mode = 'Production'; Fail = $true },
    @{ Name = 'report never fails on state'; Record = (With @{ Status = 'NotSigned' }); Mode = 'Report'; Fail = $false }
  )
  $errors = 0
  foreach ($case in $cases) {
    $casePublisher = if ($case.ContainsKey('Publisher')) { $case.Publisher } else { $publisher }
    [string[]]$thumbprints = @()
    if ($case.ContainsKey('Thumbprints')) { $thumbprints = [string[]]$case.Thumbprints }
    $failures = @(Test-SignatureRecord $case.Record $case.Mode $casePublisher $thumbprints)
    $failed = $failures.Count -gt 0
    $result = if ($failed -eq $case.Fail) { 'ok' } else { $errors++; 'MISMATCH' }
    '{0,-9} {1} ({2})' -f $result, $case.Name, ($failures -join '; ')
  }
  foreach ($pair in @(@('PDF Manager.exe', 'project'), @('PDF-Manager-0.2.0-beta.1-Setup-UNSIGNED.exe', 'project'),
      @('PDF Manager-1.0.0-portable.exe', 'project'), @('PDF Manager-1.0.0-Setup.__uninstaller.exe', 'project'),
      @('elevate.exe', 'upstream'), @('ffmpeg.dll', 'upstream'), @('notPDF Manager.exe', 'upstream'))) {
    $role = Get-FileRole $pair[0]
    if ($role -ne $pair[1]) { $errors++; "MISMATCH  role of $($pair[0]) is $role" } else { "ok        role of $($pair[0]) is $role" }
  }
  if ($errors) { throw "verify-signatures self-test: $errors case(s) failed" }
  'verify-signatures self-test passed.'
}

if ($SelfTest) { Invoke-SelfTest; return }

if ($Path.Count -eq 0) { throw 'Specify -Path (files or directories) or -SelfTest.' }
# Optional allow-list for certificate rotation (comma/space separated SHA-1 thumbprints).
$thumbprintList = [string[]]@(@($ExpectedThumbprint) + @(([string]$env:PDFM_EXPECTED_SIGNER_THUMBPRINTS) -split '[,;\s]+') |
  Where-Object { $_ -and $_.Trim() } | ForEach-Object { $_.Trim().ToUpperInvariant() })

$files = New-Object System.Collections.Generic.List[System.IO.FileInfo]
foreach ($item in $Path) {
  if (Test-Path -LiteralPath $item -PathType Leaf) { $files.Add((Get-Item -LiteralPath $item)) }
  elseif (Test-Path -LiteralPath $item -PathType Container) {
    Get-ChildItem -LiteralPath $item -Recurse -File | Where-Object { $_.Extension -in @('.exe', '.dll') } | ForEach-Object { $files.Add($_) }
  } else { throw "Path not found: $item" }
}
if ($files.Count -eq 0) { throw "No .exe or .dll files found under: $($Path -join ', ')" }
if (-not ($files | Where-Object { (Get-FileRole $_.Name) -eq 'project' })) { throw 'No project-owned executable found; refusing to report success.' }

$runSignTool = $Mode -in @('Test', 'Production')
$tool = if ($runSignTool) { Find-SignTool $SignTool } else { '' }
$records = @(foreach ($file in $files) { Get-SignatureRecord $file $tool $runSignTool })
$allFailures = New-Object System.Collections.Generic.List[string]
foreach ($record in $records) {
  foreach ($failure in @(Test-SignatureRecord $record $Mode $ExpectedPublisher $thumbprintList)) { $allFailures.Add($failure) }
}

$records | Sort-Object Role, Name | Format-Table -AutoSize Role, Name, Status, @{ Label = 'Timestamp'; Expression = { [bool]$_.TimeStamperSubject } },
  @{ Label = 'Digest'; Expression = { $_.SignToolDigest } }, SignerSubject | Out-String -Width 220 | Write-Output
if ($ReportPath) {
  [pscustomobject]@{ Mode = $Mode; ExpectedPublisher = $ExpectedPublisher; Thumbprints = $thumbprintList; Files = @($records); Failures = @($allFailures) } |
    ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $ReportPath -Encoding utf8
}
if ($allFailures.Count -gt 0) {
  foreach ($failure in $allFailures) { Write-Output "::error::$failure" }
  throw "Signature verification failed in $Mode mode ($($allFailures.Count) problem(s))."
}
if ($Mode -eq 'Report') { 'Signature report only (informational; no policy applied).' }
else { "Signature verification passed in $Mode mode for $($records.Count) file(s)." }
