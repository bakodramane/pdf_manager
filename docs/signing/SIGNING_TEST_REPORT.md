# Signing test report

Date: 29 November 2026 · Branch `feat/signpath-code-signing` · Environment:
Linux container (Node 22.23.5, npm 10.9.9) plus GitHub-hosted CI on
[pull request #12](https://github.com/bakodramane/pdf_manager/pull/12).
No SignPath account, token or certificate was available, so **no real
signing was performed**. Simulated results use synthetic fixtures and are
labelled as such; they are not evidence of live signing.

## Commands run locally

| Command | Result |
|---|---|
| `npm ci` | Passed |
| `npm run lint` | Passed (0 warnings) |
| `npm run typecheck` | Passed |
| `npm test` (Vitest, baseline) | 215 passed |
| `node --test scripts/release.test.mjs scripts/signing/signing.test.mjs` | 40 passed (23 release + 17 signing) |
| `npm run test:site` | 8 passed (includes code-signing status rules) |
| `npm run build:pages` and `npm run test:pages` | Passed (2 tests) |
| `npx playwright test --config playwright.site.config.ts` | `site.spec.ts`: 3 passed (new code-signing assertions in EN/FR); `site-pwa.spec.ts`: 1 failed — **pre-existing and environmental**: it fails identically with this branch's changes stashed, and the same test passes in hosted CI ("Product website checks" on `54af96a`) |
| actionlint 1.7.12 (built from source via the Go module proxy) on all workflows | Passed (shellcheck integration not available) |
| `git diff --check` | Passed |
| `pe-signature.mjs` against the official Electron 45.5.0 Windows archive (downloaded from GitHub; SHA-256 matched Electron's `SHASUMS256.txt`) | Parser correct on `electron.exe`, `ffmpeg.dll` (unsigned) and `d3dcompiler_47.dll` (Microsoft-signed); a stripped copy of the Microsoft DLL compares as "submitted file + 10 696-byte signature"; a one-byte tamper is rejected |
| PowerShell scripts | **Not executed locally**: installing PowerShell in this container was refused by the environment's permission policy. Executed in Windows CI (below), which found two defects that were fixed |

## Hosted CI (pull request #12)

| Job | Commit | Result |
|---|---|---|
| Lint, types, unit, build, E2E (Linux) — includes the signing regression tests | `737478c`, `e178bc6` | Passed |
| Unit, build, E2E (Windows) | `e178bc6` | Passed |
| Dependency review, CodeQL | `737478c`, `e178bc6` | Passed |
| Product website checks (Playwright EN/FR, PWA) | `54af96a`, `e178bc6` | Passed |
| Windows packages: verifier `-SelfTest` | `54af96a` | **Failed** (StrictMode `.Count` on `$null`; defect in the new script) → fixed in `bcaa94a` |
| Windows packages: verifier `-SelfTest`, `-Mode Unsigned`, release-structure deep inspection | `bcaa94a` ([run 46315983564](https://github.com/bakodramane/pdf_manager/actions/runs/46315983564)) | **Passed** — see below |
| Linux, Windows unit/E2E, dependency review | `bcaa94a` | Passed |

## Scenario matrix

Legend: **Passed** (executed), **Simulated** (synthetic fixtures or static
analysis of the workflow), **Not executed**, **Externally blocked** (needs
SignPath or a Windows machine with a real certificate).

| Scenario | Expected outcome | Result | Evidence |
|---|---|---|---|
| Normal PR | CI runs without signing access | Passed | PR #12 CI ran with read-only tokens; signing workflow has no PR trigger (`signing workflow keeps secrets, triggers and gates locked down`) |
| Fork PR | No signing secrets or production signing | Simulated | No PR trigger; preflight rejects `IS_FORK=true` and foreign repositories (`forks, pull requests and invalid release references never sign`) |
| Signing disabled | CI and Pages unaffected | Passed / Simulated | All PR CI and site checks pass with no SignPath variables; preflight fails without `SIGNPATH_ENABLED=true` |
| Missing credentials with signing requested | Clear failure | Simulated | Preflight messages for each missing variable and publisher; token check step in submit jobs (`missing credentials or configuration…`) |
| Unsigned beta | Correctly labelled outputs | Passed / CI | Release contract tests (`-UNSIGNED` names, title, notes); `-Mode Unsigned` asserts no signature on project files (Windows CI) |
| Test signing | Internal artefacts only | Simulated | Test mode uploads only `INTERNAL-TEST-SIGNED-windows-x64` (3 days); `windows` artefact only in production (static test). Live run externally blocked |
| Rejected request | Publication blocked | Simulated | Action waits for completion and fails on denial; draft requires `windows-signpath` success (`release workflow gates SignPath signing and fails closed`). Live run externally blocked |
| Timeout | Publication blocked | Simulated | `wait-for-completion-timeout-in-seconds: 5400`, job timeout 120 min; same draft gate |
| Invalid signature | Publication blocked | Simulated (PowerShell self-test case `invalid signature`) | `HashMismatch` fails every mode |
| Unexpected certificate | Publication blocked | Simulated (self-test) | Subject mismatch, thumbprint not in allow-list, publisher not configured |
| Missing timestamp | Production verification fails | Simulated (self-test) | `missing timestamp` case |
| Missing artifact | Publication blocked | Passed (Node) | Staging and `compare-dir` reject missing/extra files; release-assets contract tests |
| Modified signed EXE | Integrity verification fails | Passed (Node, synthetic and real DLL) | `modified signed executable fails integrity verification`; tampered Microsoft DLL rejected |
| Invalid release reference | Signing prevented | Passed (Node) | Production refused for feature branches, tags, PR refs; `release.yml` refuses `signpath` outside `main` |
| Successful production signing | Verified outputs eligible for publication | Simulated (Node + self-test) / Externally blocked | Preflight success case, self-test success case, signed draft notes; live signing requires SignPath |
| Website deployment | Editor and product pages unaffected | Passed | `build:pages`, `test:pages`, site Playwright, hosted "Product website checks"; acknowledgement refused while the release is unsigned |
| Uninstaller substitution | Only an identical, signed uninstaller is embedded | Passed (Node) | `signpath-substitute embeds only a verified signed uninstaller` |
| Upstream helper | `elevate.exe` never signed | Passed (Node) | `signpath-capture collects only the generated uninstaller` |

## Windows packaging evidence

From job "Windows packages (UNSIGNED development build)" on `bcaa94a`
([run 46315983564](https://github.com/bakodramane/pdf_manager/actions/runs/46315983564),
`windows-latest`, PowerShell 7):

- **Self-test:** 30 `ok`, 0 `MISMATCH` (23 policy cases and 7 role cases;
  two more cases were added afterwards, see below).
- **Unsigned mode** on `release/`: project files `PDF Manager.exe`,
  `PDF Manager-0.2.0-beta.1-Setup.exe` and `…-portable.exe` are
  `NotSigned`; upstream `d3dcompiler_47.dll` is `Valid` (subject
  `CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington,
  C=US`, timestamped); `dxcompiler.dll`, `electron_wer.dll`,
  `elevate.exe`, `ffmpeg.dll`, `vk_swiftshader.dll`, `vulkan-1.dll` are
  `NotSigned`. "Signature verification passed in Unsigned mode for 10 file(s)."
- **Release structure** (`verify-release-artifacts.ps1 -Mode Unsigned`):
  exact two-file inventory, ProductName and ProductVersion
  (`0.2.0-beta.1`) checks passed; 7-Zip found exactly one `app-64.7z` in
  each edition; the Setup embeds `$R0\Uninstall PDF Manager.exe`
  (`UninstallerSeen: true`); the Setup and portable embed the identical
  `PDF Manager.exe` (SHA-256 `05a4918f…93cf5`); `elevate.exe` is packed in
  both editions; no warnings; "Release artefact verification passed
  (Unsigned, 0.2.0-beta.1)".
- **Finding fixed after this run:** Microsoft signs `d3dcompiler_47.dll`
  with CN "Microsoft Windows", so the upstream-preservation rule (which
  compared the CN with "Microsoft Corporation") would have failed every
  Test/Production run. It now compares the organisation (`O=`), with two
  new self-test cases (another organisation; `OU` not mistaken for `O`).
  The follow-up CI run on the next commit exercises them.

## Tests requiring real Windows systems or user interaction (not executed)

- Installing, launching and uninstalling signed builds as a standard user
  on clean Windows 10/11 x64; portable launch without admin rights;
  offline OCR and core PDF operations ([checklist](RELEASE_SECURITY_CHECKLIST.md)).
- Windows Explorer "Digital Signatures" display and SmartScreen behaviour.
- Any live SignPath request (test or production), approval, rejection or
  timeout.

## FFmpeg codec compliance

Branch `fix/ffmpeg-codec-compliance`, 1 December 2026
([ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md)).

| Check | Result |
|---|---|
| `ffmpeg-v45.5.0-win32-x64.zip` downloaded from Electron's GitHub release; SHA-256 vs `SHASUMS256.txt` | Match (`446b018f…50e83e`); archive contains only `ffmpeg.dll` |
| `node scripts/ffmpeg-alternate.mjs refresh 156.0.8078.109 <default ffmpeg.dll>` | Produced `scripts/ffmpeg-alternate.json` |
| `verify` on the official non-proprietary DLL and on the default DLL | Accepted; default rejected with "DEFAULT FFmpeg (proprietary codecs)" |
| Local `electron-builder --win dir --x64` with the official Windows Electron 45.5.0 distribution (`-c.electronDist`) | "copying non-proprietary FFMPEG" before `@electron/fuses`; `win-unpacked/ffmpeg.dll` verified against the pin |
| Structural decoder analysis (AVCodec records) | Default: H.264, AAC present. Alternate: absent. MP3/Vorbis/FLAC/PCM present in both |
| Import/export analysis | `electron.exe` delay-imports 45 symbols; both builds export all of them |
| `node --test scripts/release.test.mjs scripts/signing/signing.test.mjs scripts/ffmpeg-alternate.test.mjs` | 45 passed |
| `npm run lint`, `npm run typecheck`, `npm audit --audit-level=high` | Passed |
| `npm test` | 215 passed |
| `npm run test:site`, `npm run build:pages`, `npm run test:pages` | Passed |
| `xvfb-run -a npx playwright test` (Electron + web) | 14 passed, including offline OCR (Electron), offline web edition, network blocking (development Electron runtime) |
| actionlint 1.7.12 | Passed |
| Windows CI [run 46542200010](https://github.com/bakodramane/pdf_manager/actions/runs/46542200010) (commit `5e4b607`): electron-builder injection, `win-unpacked` verification, installer **and** portable embed the pinned DLL (`FfmpegSha256` `c21924f8…50b8` in both), release artefact verification, packaged-app launch smoke test | **Passed** (window "PDF Manager — 100% local"; `ffmpeg.dll` not loaded at startup, delay-loaded) |
| All PR checks on `5e4b607` (Linux, Windows unit/E2E, Windows packages, website, dependency review, CodeQL) | **Passed** |
