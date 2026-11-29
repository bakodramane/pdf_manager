# Backwards-compatible entry point. The verifier now lives in
# scripts/signing/verify-signatures.ps1 (modes Report/Unsigned/Test/Production).
# Usage kept from earlier releases:
#   pwsh scripts/verify-signatures.ps1 -Path release [-RequireSigned]
# -RequireSigned maps to Production mode (expected publisher required).
param(
  [Parameter(Mandatory = $true)][string]$Path,
  [switch]$RequireSigned,
  [string]$ExpectedPublisher = $env:PDFM_EXPECTED_PUBLISHER
)
$ErrorActionPreference = "Stop"
$mode = if ($RequireSigned) { "Production" } else { "Report" }
& (Join-Path $PSScriptRoot "signing/verify-signatures.ps1") -Path $Path -Mode $mode -ExpectedPublisher $ExpectedPublisher
