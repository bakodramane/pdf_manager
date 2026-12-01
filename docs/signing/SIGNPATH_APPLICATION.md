# SignPath Foundation application — prepared answers

Prepared 29 November 2026 for the owner to review, adapt and submit. The
application form at <https://signpath.org/> could not be opened from the
preparation environment, so answers are grouped by topic; map them to the
form's fields when you submit ([guide](SIGNPATH_APPLICATION_GUIDE.md)).
Personal contact details, legal declarations and acceptance of terms are
deliberately left for you.

Placeholders you must fill: `<<OWNER: …>>`.

## Project

| Field | Answer |
|---|---|
| Project name | PDF Manager |
| Short description | Free, open-source PDF editor that processes documents locally, with offline text recognition (OCR) in English and French. Windows desktop app and installable web app. |
| Repository | <https://github.com/bakodramane/pdf_manager> (public, Apache-2.0) |
| Website | <https://bakodramane.github.io/pdf_manager/site/> (English) · <https://bakodramane.github.io/pdf_manager/site/fr/> (French) |
| Web editor | <https://bakodramane.github.io/pdf_manager/> |
| Downloads | <https://github.com/bakodramane/pdf_manager/releases> |
| Licence | Apache License 2.0 ([LICENSE](../../LICENSE)); no dual licensing, no paid edition |
| Maintainer | Dramane Bako, GitHub [@bakodramane](https://github.com/bakodramane) — `<<OWNER: name and contact e-mail as you want them on the application>>` |
| Code signing policy | <https://github.com/bakodramane/pdf_manager/blob/main/docs/signing/CODE_SIGNING_POLICY.md> (public after this pull request is merged) |
| Privacy policy | <https://github.com/bakodramane/pdf_manager/blob/main/PRIVACY.md> |

## Purpose and users

PDF Manager lets people organise, annotate, fill, compress, convert and
OCR PDF files without uploading them anywhere. It targets students,
teachers, researchers, administrations, NGOs and small businesses,
especially people working on slow, expensive or intermittent connections.

Public-interest value:

- **Free access:** no account, payment, advertising or usage limits.
- **Educational affordability:** works on ordinary Windows PCs and in a
  browser; suitable for schools and universities without licence budgets.
- **Offline operation:** the desktop edition includes English and French
  OCR models; the web edition can be prepared for offline use.
- **Reduced cloud dependence and local processing:** documents, OCR text
  and exports stay on the device, which matters for personal,
  administrative and research documents.
- **Low-connectivity environments:** no network is needed after
  installation; the web edition downloads OCR packs only on request.
- **Bilingual accessibility:** complete English and French interfaces,
  bilingual installer, documentation and website.

No adoption figures are claimed. The project published its first public
pre-release on 28 November 2026.

## Features

Page organisation (merge, split, extract, insert, delete, rotate, reorder,
duplicate, blank pages, images to pages); document viewer with zoom and text
selection; text and signature-image annotations; AcroForm filling; offline
OCR (searchable PDF, text, approximate Word/Excel); compression (lossless,
balanced, strong); PDF to Word/Excel and PNG/JPEG; page numbers and
watermarks; undo/redo; keyboard shortcuts. Honest limitations are listed in
the README (no redaction, encryption or cryptographic PDF signatures).

## Platforms and releases

| Item | Answer |
|---|---|
| Windows platforms | Windows 11 x64 recommended; Windows 10 x64 expected to work but not tested on clean machines this cycle |
| Architectures | x64 only |
| Packages to sign | Per-user NSIS installer (no elevation) and portable executable |
| Existing releases | `v0.2.0-beta.1` (pre-release, 28 Nov 2026): unsigned Windows installer and portable, web ZIP, two CycloneDX SBOMs, third-party notices, `SHA256SUMS.txt`, GitHub build provenance attestations |
| Release cadence | `<<OWNER: expected cadence, e.g. beta updates monthly>>` |

## Build and CI/CD

- Stack: Electron 45.5.0, React 18, TypeScript, Vite 8, pdf-lib, PDF.js
  6.5, Tesseract.js 7 with tessdata models; electron-builder 26.18 (NSIS).
- All builds run on **GitHub-hosted runners** from workflows in the
  repository: CI on every pull request (lint, type checks, unit and
  end-to-end tests on Linux and Windows, `npm audit` gate, dependency
  review), CodeQL, a draft-only release workflow, and Pages deployment.
- Dependencies install with `npm ci` from the lockfile; third-party actions
  are pinned to full commit SHAs; OCR and PDF.js assets are digest-pinned.
- Signing integration (prepared, disabled until acceptance):
  `.github/workflows/windows-code-signing.yml` with the official
  `signpath/github-action-submit-signing-request` (pinned v3.2), origin
  verification on `main`, manual approval, and independent verification
  before a draft release is created.

## Security

Electron renderer served from a private `app://` scheme with a strict CSP;
all network requests, permissions, devices, new windows and remote
downloads denied; Electron fuses (no Node mode, no `NODE_OPTIONS`, no
inspector, ASAR integrity, ASAR-only loading); resource limits for PDFs and
images; private vulnerability reporting ([SECURITY.md](../../SECURITY.md));
threat model and ADRs in `docs/`.

## Privacy

No telemetry, analytics, accounts, crash reporting or automatic update
checks. The desktop app blocks network access from its interface; links open
in the system browser only when clicked. The web edition fetches only its
own files from its host. Statement: "This program will not transfer any
information to other networked systems unless specifically requested by the
user or the person installing or operating it."

## Requested signing coverage

Authenticode signing of four project build outputs per release:
`PDF Manager.exe` (Electron runtime renamed with PDF Manager resources and
fuses), `Uninstall PDF Manager.exe` (generated NSIS uninstaller), and the
outer `PDF-Manager-<version>-Setup.exe` and `PDF-Manager-<version>-portable.exe`.
FFmpeg is Electron's official non-proprietary build (no H.264/AAC
decoders; [ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md)).
Upstream binaries (Electron/Chromium DLLs, Microsoft DLL, NSIS plugins,
electron-builder's `elevate.exe`) will **not** be signed. Because NSIS
containers cannot be deep-signed, each release uses two signing requests in
the same workflow run. Details: [inventory](SIGNABLE_ARTIFACT_INVENTORY.md),
[architecture](SIGNING_ARCHITECTURE.md).

## Maintainer responsibilities and approvals

PDF Manager currently has **one maintainer**, who is repository owner,
reviewer, release maintainer and signing approver. Changes go through pull
requests with CI; contributions may include AI-assisted changes reviewed by
the maintainer. Release signing requires manual approval in SignPath for
each request; publication of the GitHub release is manual after verification.
The project will add a second reviewer/approver when one is available.
Questions for the Foundation are listed in the
[eligibility assessment](SIGNPATH_ELIGIBILITY_ASSESSMENT.md#questions-for-the-foundation).

## Why free code signing

Unsigned executables are blocked or discouraged by SmartScreen and by many
school, university and public-sector device policies, which are exactly the
environments PDF Manager is meant for. Signing lets users and administrators
confirm the publisher and file integrity. A commercial certificate is a
recurring cost the volunteer project cannot sustain while keeping the
software free.
