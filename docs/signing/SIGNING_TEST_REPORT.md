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
| `pe-signature.mjs` against the official Electron 45.5.0 Windows archive | Parser correct on `electron.exe`, `ffmpeg.dll` (unsigned) and `d3dcompiler_47.dll` (Microsoft-signed); a stripped copy of the Microsoft DLL compares as "submitted file + 10 696-byte signature"; a one-byte tamper is rejected |
| PowerShell scripts | **Not executed locally**: installing PowerShell in this container was refused by the environment's permission policy. Executed in Windows CI (below) |

## Hosted CI (pull request #12)

| Job | Commit | Result |
|---|---|---|
| Lint, types, unit, build, E2E (Linux) — includes the signing regression tests | `737478c`, `e178bc6` | Passed |
| Unit, build, E2E (Windows) | `e178bc6` | Passed |
| Dependency review, CodeQL | `737478c`, `e178bc6` | Passed |
| Product website checks (Playwright EN/FR, PWA) | `54af96a`, `e178bc6` | Passed |
| Windows packages: verifier `-SelfTest`, `-Mode Unsigned`, release-structure deep inspection | see [Windows packaging evidence](#windows-packaging-evidence) | see below |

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

To be confirmed from the "Windows packages (UNSIGNED development build)"
job; see the final status in the pull request description.

## Tests requiring real Windows systems or user interaction (not executed)

- Installing, launching and uninstalling signed builds as a standard user
  on clean Windows 10/11 x64; portable launch without admin rights;
  offline OCR and core PDF operations ([checklist](RELEASE_SECURITY_CHECKLIST.md)).
- Windows Explorer "Digital Signatures" display and SmartScreen behaviour.
- Any live SignPath request (test or production), approval, rejection or
  timeout.
