# SignPath code signing — implementation report

| | |
|---|---|
| Task | `.github/prompts/SIGNPATH_CODE_SIGNING_AGENT_PROMPT.md` |
| Branch | `feat/signpath-code-signing` |
| Base | `main` at `ff086106bcaf10b7077a616a836a5a84c5e849fb` |
| Pull request | <https://github.com/bakodramane/pdf_manager/pull/12> |
| Date | 29 November 2026 |
| Outcome | **Partial by design**: all preparatory work that needs no external credentials is complete; Foundation acceptance, SignPath configuration, live signing and signed publication are blocked on the owner and the Foundation |

## Executive summary

PDF Manager is assessed **`READY_TO_APPLY_WITH_CONDITIONS`** for the
SignPath Foundation programme. The repository now contains an honest code
signing policy, a complete application package, bilingual user verification
guides, a website status block that cannot claim signing prematurely, and a
disabled-by-default, fail-closed SignPath pipeline. Nothing has been signed;
no SignPath account, token, identifier or certificate exists; published
releases stay unsigned and clearly labelled.

## Readiness declaration

| Area | Status | Evidence |
|---|---|---|
| Application preparation | `READY` | Assessment, answers, evidence and guide in `docs/signing/`; owner must confirm current terms, MFA, branch protection and the ffmpeg question before submitting |
| Repository security | `PARTIALLY_READY` | Least-privilege workflows, SHA pins, CODEOWNERS, fail-closed gates added; `main` is not protected (direct pushes observed) and MFA is unverifiable |
| Integration readiness | `PARTIALLY_READY` | Workflow, hook stages, artefact configurations and verifiers implemented; Node tests, actionlint and Windows CI (unsigned path, PowerShell self-test) — see [test report](SIGNING_TEST_REPORT.md); the signed path has never run because SignPath is not configured |
| Live SignPath configuration | `BLOCKED` | Requires Foundation acceptance and owner accounts |
| Production signing | `NOT_READY` | Depends on the above and a successful test-signing run |
| Signed-release publication | `NOT_READY` | No signed artefact exists |

## Baseline (audit)

- Public Apache-2.0 repository, owner `bakodramane`, created 16 June 2026,
  46 commits on `main`, ten merged pull requests, CI/CodeQL/Dependabot
  active; open Dependabot PRs #6, #7, #11 (#11 fails CI).
- Published pre-release `v0.2.0-beta.1` (28 Nov 2026): unsigned `-UNSIGNED`
  NSIS installer and portable, web ZIP, two SBOMs, notices, checksums and
  build provenance.
- Existing signing support: provider-neutral `build/sign.cjs` (`signtool`),
  `scripts/verify-signatures.ps1` (informational unless `-RequireSigned`),
  `release.yml` with boolean `signed` input, protected `release-signing`
  environment concept.
- Website: bilingual product site with per-file Authenticode status from a
  validated release snapshot.
- Electron 45.5.0 (latest 45.x), electron-builder 26.18.0, PDF.js 6.5.438,
  Tesseract.js 7.0.0 — all latest on npm on 29 Nov 2026; `npm audit`: 0
  high/critical, 6 moderate build-time `minimatch` findings (already
  accepted with a review date).

## Changes

### Security and supply chain
- `release.yml`: `signing` choice (`unsigned` default, `signpath`,
  `signtool`); SignPath only from `main`; draft gated on exactly one Windows
  path succeeding; unsigned builds verified to carry no signature; signed
  builds verified in Production mode (expected publisher mandatory).
- New reusable `windows-code-signing.yml` (see architecture) with separated
  duties: only submit jobs see the token; no PR/push triggers; preflight
  gate; no dependency cache; SHA-pinned official SignPath action v3.2.
- `build/sign.cjs`: `signpath-capture` and `signpath-substitute` stages;
  never signs upstream `elevate.exe`.
- `scripts/signing/pe-signature.mjs`: proves returned files equal submitted
  files plus a signature (validated against a real Microsoft-signed DLL).
- `scripts/signing/signing-config.mjs`: trusted-origin and configuration
  preflight; `artifacts.mjs`: exact staging contracts.
- `scripts/signing/verify-signatures.ps1`, `verify-release-artifacts.ps1`:
  Authenticode policy (Report/Unsigned/Test/Production), publisher,
  thumbprint allow-list for rotation, EKU, timestamp, SHA-256 digest,
  signtool, upstream-signature preservation, inventory, version resources,
  embedded app and uninstaller; `-SelfTest` in CI.
- `.github/CODEOWNERS` for sensitive paths.

### SignPath templates
- `.signpath/artifact-configurations/app-binaries.xml`,
  `distribution-executables.xml` (metadata-restricted, project files only,
  traceability parameters).
- `.signpath/pipeline-policies/release-signing.yml`, `test-signing.yml`.

### Website and documentation
- `website/data/code-signing.json` + `scripts/site-signing.mjs`: bilingual
  status block; acknowledgement only when `active` **and** the promoted
  release is `signed-verified`.
- `docs/signing/` (16 documents), updates to README (EN/FR), SECURITY,
  CONTRIBUTING, CHANGELOG, release and distribution docs.

## Architecture

Two SignPath requests per release because SignPath cannot deep-sign NSIS:
(1) `PDF Manager.exe` + generated uninstaller, (2) Setup + portable. Each
request needs manual approval (required for OSS). Full design, trust
boundaries, threat model and failure handling:
[SIGNING_ARCHITECTURE.md](SIGNING_ARCHITECTURE.md).

## Design decisions and deviations from the brief

| Decision | Reason |
|---|---|
| Two artifact-configuration variables instead of `SIGNPATH_ARTIFACT_CONFIGURATION_SLUG` | Two requests are needed (NSIS not deep-signable) |
| Production signing only from `main` (not tags) | SignPath origin verification restricts *branches*; tag behaviour unconfirmed (question 6) |
| Manual dispatch of the signing workflow is test-only | Production must flow into the draft job to keep publication gated |
| Expected publisher not hard-coded; thumbprint allow-list for rotation | The certificate subject is unknown until issued; avoids invented identities |
| `-Mode Unsigned` now asserts the absence of signatures in unsigned builds | Ensures `-UNSIGNED` labels are truthful |
| Signtool route now requires `PDFM_EXPECTED_PUBLISHER` | Accepting any publisher would not be fail-closed |
| `elevate.exe` never signed; `packElevateHelper` left unchanged | Signing upstream code is not allowed; disabling the helper changes packaging and needs Windows validation first |
| `ffmpeg.dll` not replaced (superseded) | Later replaced by Electron's non-proprietary build — [ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md) |
| No `CODE_OF_CONDUCT.md` added | Governance commitment for the owner to choose |

## Official references (accessed 29 November 2026)

| Reference | Access |
|---|---|
| <https://docs.signpath.io/trusted-build-systems/github>, `/origin-verification/`, `/projects`, `/artifact-configuration` (syntax, reference, examples), `/pipeline-policies`, `/users`, editions data | Read from the documentation source <https://github.com/SignPath/documentation> at `79ccd4a3b084e7983cf11e50555420239ffa2dd3` (direct site blocked by the environment's network policy) |
| <https://github.com/SignPath/github-action-submit-signing-request> | Read; v3.2 = `a2c5b60d9c75f073142b653c354b632eedce097b` (20 Nov 2026) |
| <https://github.com/SignPath/demo-github-actions> | Read at `92309b40f94d1e410089b9ba8f237471d6fb41d1` |
| <https://signpath.org/>, <https://signpath.org/terms> | **Not accessible** (HTTP 403 from the environment proxy); Foundation-specific criteria are marked for owner confirmation |
| <https://www.electron.build/> | Behaviour verified in the installed electron-builder 26.18.0 source (`NsisTarget.js`, `winPackager.js`, `nsisUtil.js`) |
| <https://docs.github.com/en/actions/security-for-github-actions> | Not fetched in this session; workflow hardening follows the repository's existing conventions and SignPath's documented permissions (`actions: read`, `contents: read`) |

## Tests

See [SIGNING_TEST_REPORT.md](SIGNING_TEST_REPORT.md) for commands, results
and the scenario matrix (passed, simulated, not executed, externally
blocked).

## Limitations and residual risks

- No live SignPath validation: artifact configurations, policies and the
  action call are untested against the service.
- NSIS uninstaller reproducibility between the capture and packaging runs
  is assumed; if it does not hold, packaging fails closed (safe but blocks
  signing) and the design needs a different approach.
- The structure assumptions of `verify-release-artifacts.ps1` (embedded
  `app-64.7z`, uninstaller visible to 7-Zip, ProductVersion = version,
  identical embedded app in both editions) were **confirmed** on Windows CI
  for the unsigned build (run 46315983564). Signed-mode behaviour (Test and
  Production policies on real signatures) is exercised only by the
  self-test until SignPath is configured.
- Single maintainer: no independent review or approval.
- FFmpeg: non-proprietary build now shipped (ADR-001); Foundation confirmation pending; renamed Electron runtime ownership
  question.
- SmartScreen reputation is not guaranteed by signing.

## Owner actions

[MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md) (A: before applying,
B: after acceptance, C: first signed release).

## Release procedure after activation

[Runbook → routine signed release](SIGNING_OPERATIONS_RUNBOOK.md#routine-signed-release)
and [release security checklist](RELEASE_SECURITY_CHECKLIST.md).

## Persistence

Checkpoints pushed to `origin/feat/signpath-code-signing` and verified with
`git ls-remote` after each push (full SHAs in the PR description and the
final task report): `f2f52be0b2b1b3d9292fd99df7774f07d81869b2`,
`737478cccbf3efe05d943ad34069ee5af9f22576`,
`54af96a4408e0423a945ea5a721d0c809b6b9625`,
`e178bc6659cbb8ee03fb20e3fa21304e8709e2db`, and later commits listed in the
pull request.
