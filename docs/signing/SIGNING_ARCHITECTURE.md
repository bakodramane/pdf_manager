# Windows signing architecture

Status: **implemented, disabled by default, not yet validated against
SignPath** (no SignPath project exists yet). Components:
[`windows-code-signing.yml`](../../.github/workflows/windows-code-signing.yml),
[`release.yml`](../../.github/workflows/release.yml),
[`build/sign.cjs`](../../build/sign.cjs),
[`scripts/signing/`](../../scripts/signing), and
[`.signpath/`](../../.signpath).

## Flow

```mermaid
flowchart TD
  A[Maintainer: Release draft, signing=signpath, on main] --> P[preflight<br/>repo, fork, event, ref=main,<br/>SIGNPATH_ENABLED, variables]
  P --> B[build - windows-latest, no secrets<br/>npm ci, npm run build,<br/>electron-builder --win dir,<br/>capture generated uninstaller]
  B -->|artifact signpath-unsigned-app| S1[sign-app - environment signpath-production<br/>SignPath request 1: app-binaries<br/>manual approval in SignPath]
  S1 -->|returned files = submitted + signature| K[package - windows-latest, no secrets<br/>insert signed PDF Manager.exe,<br/>--prepackaged --win portable nsis,<br/>embed signed uninstaller after content check]
  K -->|artifact signpath-unsigned-distribution| S2[sign-distribution - environment signpath-production<br/>SignPath request 2: distribution-executables<br/>manual approval in SignPath]
  S2 -->|returned files = submitted + signature| V[verify - windows-latest, no secrets<br/>inventory, version, publisher, EKU,<br/>timestamp, SHA-256 digest, signtool,<br/>embedded app + uninstaller, upstream DLLs]
  V -->|artifact windows| D[draft - checksums, provenance,<br/>DRAFT release only]
  W[web job] --> D
  D --> M[Maintainer reviews and publishes manually]
```

This implements the required conceptual sequence:

| Step | Where |
|---|---|
| 1. Build and test | `checks` (reusable CI) then `build` (`npm ci`, `npm run build`) |
| 2. Unpackaged Windows app | `electron-builder --win dir` (fuses applied, unsigned) |
| 3. Sign project-owned executables | SignPath request 1: `PDF Manager.exe` and the generated uninstaller |
| 4. Package installer and portable with the signed app | `package` job, `--prepackaged`, `signpath-substitute` hook |
| 5. Sign final installer and portable | SignPath request 2 |
| 6. Retrieve and independently verify | `pe-signature.mjs compare-dir` in each submit job; `verify-release-artifacts.ps1` on Windows |
| 7. Final checksums and integrity metadata | `draft` job: `SHA256SUMS.txt`, separate verification, build provenance attestation over final files |
| 8. Publish only verified artefacts | draft job runs only if exactly one Windows path succeeded; publication stays manual |

## Why two signing requests

SignPath deep-signs ZIP, MSI and similar containers, but **NSIS is not a
supported composite format**. electron-builder also generates the NSIS
uninstaller in the middle of packaging and passes it to the signing hook.
The design therefore:

1. builds `win-unpacked` once, then runs a throwaway NSIS build with
   `PDFM_SIGN_MODE=signpath-capture`, whose hook copies the generated
   uninstaller (the uninstaller contains no app payload);
2. signs `PDF Manager.exe` and the uninstaller together (request 1);
3. rebuilds the installer and portable from the signed `win-unpacked` with
   `PDFM_SIGN_MODE=signpath-substitute`: the hook proves that the freshly
   generated uninstaller equals the signed one apart from its signature and
   embeds the signed copy; if NSIS output were not byte-identical between
   runs, packaging **fails** rather than embedding an unverified file;
4. signs the two outer executables (request 2).

Both requests need manual approval in SignPath (required for Open Source
Code Signing), so a production release needs two approvals.

## Trust boundaries

| Boundary | Control |
|---|---|
| Untrusted PR and fork code | Signing workflow has no `pull_request`, `push`, `schedule` or `workflow_run` trigger; preflight rejects forks, non-canonical repositories and non-`workflow_dispatch` events; CI on PRs runs with read-only tokens and no secrets |
| Release reference | Production only from `refs/heads/main` (checked by `release.yml` and preflight); SignPath release policy should also restrict allowed branches to `main` |
| Secret exposure | `SIGNPATH_API_TOKEN` exists only as an environment secret of `signpath-test`/`signpath-production`; only `sign-app` and `sign-distribution` declare those environments; build, package and verify jobs never reference secrets (asserted by `signing.test.mjs`) |
| Third-party code in the pipeline | Actions pinned to full commit SHAs (SignPath action `a2c5b60…` = v3.2); `npm ci` from the lockfile without cache; Electron download checksum-verified |
| Artefact substitution | SignPath fetches the artefact by GitHub artifact ID from this run; returned files are proven byte-identical to the submitted ones apart from the signature; staging allow-lists exact file names |
| Publication | `draft` consumes only the `windows` artefact uploaded after Windows verification; it requires the SignPath path to succeed and the unsigned path to be skipped; drafts are never published automatically |

## Approval points

1. GitHub environment `signpath-production`: optional required reviewer and
   deployment branch rule `main` (owner setting).
2. SignPath release-signing policy: manual approval of request 1.
3. SignPath release-signing policy: manual approval of request 2.
4. Manual publication of the GitHub draft after the
   [release security checklist](RELEASE_SECURITY_CHECKLIST.md).

## Failure handling

| Failure | Effect |
|---|---|
| Missing or invalid configuration, signing disabled | Preflight fails with an explicit message; nothing is built or submitted |
| Missing API token | Submit job fails before contacting SignPath |
| Request rejected, failed or not completed within 5 400 s | SignPath action fails; later jobs and the draft do not run |
| Returned file differs from the submitted file other than by a signature | `pe-signature.mjs` fails; nothing is uploaded |
| Uninstaller differs between capture and packaging | Hook throws; packaging fails |
| Unexpected certificate, missing timestamp, wrong digest, invalid signature, missing or extra file, wrong version | `verify-release-artifacts.ps1` fails; no `windows` artefact; draft skipped |
| Any failure | No silent fallback to unsigned files: the unsigned job is skipped in SignPath mode, and the draft's condition requires the SignPath path |

## Modes

| Mode | Trigger | Policy | Output | Publication |
|---|---|---|---|---|
| `unsigned` | Release (draft) default, tag pushes | none | `-UNSIGNED` executables; `Unsigned` verification proves they carry no signature | Draft marked UNSIGNED, authorised beta only |
| `test` | Manual dispatch of *Windows code signing (SignPath)* on a branch | test-signing | `INTERNAL-TEST-SIGNED-windows-x64` (3-day retention) and evidence | Never |
| `production` | Release (draft), `signing: signpath`, on `main` | release-signing | Verified `windows` artefact → draft | Manual, after review |
| `signtool` | Release (draft), `signing: signtool` | provider-neutral hook | as before | Manual |

## Threat model (signing-specific)

| Threat | Mitigation | Residual risk |
|---|---|---|
| Malicious PR obtains a signature | No signing trigger for PRs; production only on `main`; SignPath origin verification and allowed branches; manual approval | A malicious change merged to `main` would be signed: mitigated by branch protection and review (single maintainer limits this) |
| Stolen API token used outside CI | SignPath trusted build system verification rejects non-GitHub submissions; manual approval; token only in environment secrets | Token rotation is manual ([runbook](SIGNING_OPERATIONS_RUNBOOK.md)) |
| Compromised dependency or action | Lockfile, SHA pins, Dependabot review, no cache, SignPath malware scan | A compromised pinned dependency would be built and could be signed; reviewers must read dependency diffs |
| Re-run of an old vulnerable build | Pipeline policy template `disallow_reruns: true` | Requires the owner to activate pipeline policies |
| Wrong file signed or file swapped after signing | Exact staging, content proof, Windows verification, checksums after signing, provenance | — |
| Third-party code signed under the project identity | Artifact configurations name only project files; hook never signs `elevate.exe` | Electron runtime ownership question pending Foundation answer |
| Misleading public claims | Site acknowledgement gated on verified signing; release notes per provider | Owner must update `code-signing.json` truthfully |

## Recovery

See the [operations runbook](SIGNING_OPERATIONS_RUNBOOK.md): re-run from a
fresh workflow run (never re-run an old run), revoke tokens, disable
`SIGNPATH_ENABLED`, withdraw drafts, and contact SignPath for certificate
issues.
