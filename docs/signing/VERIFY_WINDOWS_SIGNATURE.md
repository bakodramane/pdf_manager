# Verify a PDF Manager Windows download

*[Version française](VERIFY_WINDOWS_SIGNATURE.fr.md)*

## What a signature tells you

An Authenticode signature confirms **who published a file** and that **the
file has not changed since it was signed**. It does not prove that the
software is free of vulnerabilities or defects. Windows SmartScreen may
still warn about a new signed release until it builds reputation.

## Current status

**PDF Manager's Windows releases are currently unsigned.** Their file names
end in `-UNSIGNED.exe`, and Windows shows no "Digital Signatures" tab for
them. For an unsigned file, rely on the SHA-256 checksum and build
provenance below, or use the [web editor](https://bakodramane.github.io/pdf_manager/)
where your organisation does not allow unsigned software. Signed releases
will be announced in the [code signing policy](CODE_SIGNING_POLICY.md), which
will also list the exact expected publisher.

## 1. Check the checksum (all releases)

From the download folder, in PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\PDF-Manager-<version>-Setup.exe'
```

Compare the result with the line for that file in the release's
`SHA256SUMS.txt` (also shown on the product website). Provenance checks with
the GitHub CLI are described in the [release verification guide](../release/verify.md).

## 2. Check the signature in Windows Explorer (signed releases)

1. Right-click the downloaded `.exe` and choose **Properties**.
2. Open the **Digital Signatures** tab. If it is missing, the file is not
   signed: do not treat it as a signed release.
3. Select the signature and choose **Details**. Expect **"This digital
   signature is OK."**
4. Check the **signer name** against the publisher listed in the
   [code signing policy](CODE_SIGNING_POLICY.md), and check that a
   **countersignature (timestamp)** is present.

## 3. Check the signature in PowerShell (signed releases)

```powershell
$sig = Get-AuthenticodeSignature -LiteralPath '.\PDF-Manager-<version>-Setup.exe'
$sig | Format-List Status, StatusMessage
$sig.SignerCertificate | Format-List Subject, Issuer, Thumbprint, NotBefore, NotAfter
$sig.TimeStamperCertificate | Format-List Subject
```

Expected: `Status : Valid`; the signer subject matches the published
publisher; a timestamp certificate is present.

| Status | Meaning | What to do |
|---|---|---|
| `Valid` | Signed and unchanged, chain trusted | Check the publisher name too |
| `NotSigned` | No signature | Expected for `-UNSIGNED` beta files only |
| `HashMismatch` | File changed after signing | **Do not run it**; delete it and report it |
| `NotTrusted` / `UnknownError` | Chain not trusted (for example an internal test signature) | Do not use; official releases never carry test signatures |

With the Windows SDK installed you can also run
`signtool verify /pa /all /v '<file>'`.

## 4. Installed files (signed releases)

After installation, the application and uninstaller are in
`%LOCALAPPDATA%\Programs\PDF Manager\`. Check `PDF Manager.exe` and
`Uninstall PDF Manager.exe` the same way. Some bundled third-party DLLs
(from Electron and Chromium) are unsigned or signed by their own publisher
(for example Microsoft); this is expected.

## Report a problem

If a signature is invalid, names an unexpected publisher, or a checksum
does not match, do not run the file. Report it privately as described in
[SECURITY.md](../../SECURITY.md).
