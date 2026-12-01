# SignPath Foundation eligibility assessment

Internal, evidence-based self-assessment prepared on **29 November 2026**
against `main` at `ff086106bcaf10b7077a616a836a5a84c5e849fb`. It is **not** a
decision by, or on behalf of, the SignPath Foundation.

## Conclusion

**`READY_TO_APPLY_WITH_CONDITIONS`**

PDF Manager meets the substantive open-source, release, documentation,
privacy and trusted-build expectations that could be verified. The project
should apply once the owner has completed the conditions below, because
several Foundation requirements depend on account settings and on the
current Foundation terms, which only the owner can confirm.

Conditions before submission (details in [MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md)):

1. **Re-read the current terms** at <https://signpath.org/terms> and compare
   them with the "Foundation criteria" rows below. They could not be
   retrieved from this build environment (see [Sources](#sources)).
2. **Enable multi-factor authentication** on the GitHub account and, later,
   the SignPath account.
3. **Merge this pull request**, so the code signing policy, verification
   guides and website disclosure are public on `main` and the product site.
4. **Protect `main`** with a ruleset (pull request required, no force push,
   no deletion, required CI checks). Recent commits were pushed directly to
   `main` (for example `ff08610`, `e018685`, `1ffc2c9`).
5. **FFmpeg (row L4):** proprietary-codec `ffmpeg.dll` replaced by Electron's
   non-proprietary build ([ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md));
   send the [FFmpeg enquiry](SIGNPATH_FFMPEG_ENQUIRY.md) with the application.
6. **Disclose the single-maintainer governance** honestly in the application
   and ask whether it is acceptable; see row G2.

## Status legend

`COMPLIANT` · `PARTIALLY_COMPLIANT` · `NON_COMPLIANT` · `NOT_VERIFIABLE` ·
`NOT_APPLICABLE`. Responsible party: **Owner** (Dramane Bako, GitHub
`bakodramane`), **Repo** (change made in this pull request), **SignPath**
(Foundation or SignPath.io decision).

## Sources

| Source | Status on 29 Nov 2026 | Use |
|---|---|---|
| SignPath documentation, source of docs.signpath.io: <https://github.com/SignPath/documentation> at `79ccd4a3b084e7983cf11e50555420239ffa2dd3` (26 Nov 2026) | Read in full for the relevant pages | Official technical requirements: GitHub trusted build system, origin verification, signing policies, artifact configuration, pipeline policies, Open Source edition features (`docs/_data/editions.yml`) |
| `signpath/github-action-submit-signing-request` v3.2 (`a2c5b60d9c75f073142b653c354b632eedce097b`, 20 Nov 2026) | Read (`action.yml`) | Action inputs and outputs |
| `SignPath/demo-github-actions` at `92309b40f94d1e410089b9ba8f237471d6fb41d1` | Read | Reference workflow |
| <https://signpath.org/>, <https://signpath.org/terms>, application form | **Not reachable** (network policy of this environment: HTTP 403 at the proxy) | Foundation criteria below are therefore marked **owner to confirm** |
| <https://docs.signpath.io/> | Not reachable directly; the same content was read from the documentation source repository above | — |

Requirements the official documentation states for the **Open Source Code
Signing** edition (`docs/_data/editions.yml`): one standard (OV) certificate
"issued to SignPath Foundation"; projects apply individually; manual approval
**required**; trusted build systems **required**; origin verification
**required**; metadata constraints **required**; policies for certificates
**required**; malware detection enabled (cannot be disabled for OSS,
`docs/projects.md`); deep signing available; one CI pipeline per project.
The GitHub connector checks, "For OSS projects: All jobs of the GitHub
workflow leading up to the signing request were executed on GitHub-hosted
agents" (`docs/trusted-build-systems/github.md`).

## Eligibility matrix

### Licensing and components

| # | Requirement | Status | Evidence | Gap | Corrective action | Responsible |
|---|---|---|---|---|---|---|
| L1 | OSI-approved licence for the project | COMPLIANT | [`LICENSE`](../../LICENSE) (Apache-2.0); GitHub reports `Apache-2.0`; README "Author and licence" | — | — | — |
| L2 | No commercial dual licensing or proprietary edition (Foundation criterion, owner to confirm) | COMPLIANT | No other licence, paid tier or closed edition in the repository, README or site | — | Confirm in the application | Owner |
| L3 | Distributed third-party components under open-source licences | COMPLIANT | `npm run build` generates `build-meta/licenses.json`: 208 shipped packages, all MIT, ISC, Apache-2.0, BSD-2/3-Clause, 0BSD, Unlicense, BlueOak-1.0.0, MIT AND Zlib, MIT AND OFL-1.1 (fonts), or `MIT OR GPL-3.0-or-later` (JSZip, used under MIT). `scripts/third-party-notices.mjs` fails the build on an unknown licence. OCR models: Apache-2.0 (tessdata). Electron: MIT; Chromium notices shipped as `LICENSES.chromium.html` | One package (`buffers@0.1.1`) has no licence file; recorded as MIT/X11 with a reviewed override; it is a Node-only dependency not expected in the browser bundle | None required; mention the override if asked | Owner |
| L4 | No proprietary components | COMPLIANT (technical criteria AC1–AC7 verified, including Windows CI [run 46542200010](https://github.com/bakodramane/pdf_manager/actions/runs/46542200010)); Foundation confirmation and LGPL source-availability review outstanding | **Before:** Electron's default `ffmpeg.dll` is built with `ffmpeg_branding = "Chrome"`, `proprietary_codecs = true` (Electron `v45.5.0` `build/args/all.gn`); its registered decoders include H.264 and AAC. (The first version of this row cited codec-name strings, which also occur in the non-proprietary build and are not evidence.) **Now:** `downloadAlternateFFmpeg: true` ships Electron's official non-proprietary build (`build/args/ffmpeg.gn`: Chromium branding, `proprietary_codecs = false`; archive SHA-256 `446b018f…e83e` = Electron `SHASUMS256.txt`; DLL `c21924f8…50b8`; no H.264/AAC/HEVC decoders, MP3/Vorbis/FLAC/PCM present). Windows CI confirmed that installer and portable both embed the pinned DLL and that the packaged app starts. Pinned and verified in CI, Release and the SignPath build ([ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md)). FFmpeg is LGPL-2.1-or-later; attributed in notices and SBOM | Foundation has not confirmed acceptability; LGPL source-availability approach not legally reviewed | Send the [FFmpeg enquiry](SIGNPATH_FFMPEG_ENQUIRY.md); owner decides whether to host corresponding source | Owner + SignPath |
| L5 | Licence and notices shipped with binaries | COMPLIANT | `electron-builder.yml` `extraFiles` (LICENSE.txt, THIRD-PARTY-NOTICES.txt); Electron adds `LICENSE.electron.txt` and `LICENSES.chromium.html`; release assets include notices and two CycloneDX SBOMs | — | — | — |

### Project status

| # | Requirement | Status | Evidence | Gap | Corrective action | Responsible |
|---|---|---|---|---|---|---|
| P1 | Public source repository | COMPLIANT | `bakodramane/pdf_manager`: public, not a fork, not archived (GitHub search API, 29 Nov 2026) | — | — | — |
| P2 | Actively maintained (Foundation criterion, owner to confirm) | PARTIALLY_COMPLIANT | 46 commits on `main`; repository created 16 June 2026; 43 commits between 23 and 29 November 2026; Dependabot and CodeQL active; open Dependabot PRs #6, #7 and #11 | Short public history (first public release on 28 November 2026), one maintainer, no external contributors or stars yet. The Foundation may weigh maturity | Apply honestly; keep merging security updates (#11 currently fails CI: major ESLint and TypeScript upgrades need work) | Owner |
| P3 | Already released in the form to be signed | COMPLIANT | Published pre-release `v0.2.0-beta.1` (28 Nov 2026) with Windows NSIS installer and portable executables, labelled `-UNSIGNED`, plus checksums, SBOMs and provenance | Only a beta exists | Mention the beta status; first signed release can be the next beta or `0.2.0` | Owner |
| P4 | Functionality documented on the download page | COMPLIANT | README "What it does" and user guide; bilingual product site <https://bakodramane.github.io/pdf_manager/site/> with features, limits, downloads and FAQ | — | — | — |
| P5 | No malware or potentially unwanted software | COMPLIANT (self-assessed) | No bundled offers, adware, telemetry, auto-update or background services; per-user install without elevation (`requestedExecutionLevel: asInvoker`, `allowElevation: false`); desktop blocks network (`electron/main.cjs` `hardenSession`); CodeQL `security-extended` | Antivirus reputation of unsigned binaries unknown; SignPath scans for malware (cannot be disabled for OSS) | None | — |
| P6 | Owner and maintainer identity | COMPLIANT | Repository owner `bakodramane`; copyright "Dramane Bako" (`electron-builder.yml`); `package.json` author "D.Bako" | The Windows CompanyName resource is "D.Bako", the copyright line says "Dramane Bako" | Optional: align the `author.name` used as CompanyName before the first signed release (would change artifact-configuration restrictions) | Owner |

### Build and origin

| # | Requirement | Status | Evidence | Gap | Corrective action | Responsible |
|---|---|---|---|---|---|---|
| B1 | Built on a trusted build system (GitHub Actions, GitHub-hosted runners) | COMPLIANT | All jobs `runs-on: ubuntu-latest`/`windows-latest`; new `windows-code-signing.yml` builds and submits only from GitHub-hosted runners | — | Link the predefined "GitHub.com" trusted build system to the SignPath project after acceptance | Owner |
| B2 | Origin verification: repository, branch, commit, build URL; build settings from source control; no caching from unverified builds | COMPLIANT (prepared) | Preflight `scripts/signing/signing-config.mjs` allows production only for `bakodramane/pdf_manager`, non-fork, `workflow_dispatch`, `refs/heads/main`; signing builds use `npm ci` without dependency cache; signing request parameters record version, commit and run URL | Not yet validated by SignPath | Configure "Verify origin", repository URL and allowed branch `main` on the release-signing policy | Owner |
| B3 | Source-to-binary traceability | COMPLIANT | GitHub artifact IDs submitted to SignPath; `pe-signature.mjs` proves each signed file is the submitted file plus a signature; SHA-256 checksums and build provenance attestations after signing; `signing-evidence-*` artefact | — | — | — |
| B4 | Reproducible dependency installation | COMPLIANT | `package-lock.json`, `npm ci`, Electron binary checksum-verified, OCR/PDF.js assets digest-pinned (`scripts/asset-digests.json`), actions pinned to full SHAs | Bit-for-bit reproducibility not demonstrated | None required | — |
| B5 | Only project-owned binaries signed | COMPLIANT (prepared) | Artifact configurations sign only `PDF Manager.exe`, the generated uninstaller, the Setup and the portable executable; upstream DLLs and `elevate.exe` are never submitted; [inventory](SIGNABLE_ARTIFACT_INVENTORY.md) | `PDF Manager.exe` is Electron's `electron.exe` with PDF Manager resources, icon and fuses: ownership of that file needs Foundation confirmation | Ask the Foundation to confirm treatment of the renamed Electron executable (standard for Electron apps) | SignPath |

### Governance and security

| # | Requirement | Status | Evidence | Gap | Corrective action | Responsible |
|---|---|---|---|---|---|---|
| G1 | Code signing policy published, with team roles (Foundation criterion, owner to confirm wording) | COMPLIANT once merged | [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md), linked from README, SECURITY, release docs and both language versions of the site | Public only after merge | Merge; re-check the required section list against current terms | Owner |
| G2 | Code review by people other than the author | PARTIALLY_COMPLIANT | All substantive changes arrive through pull requests with CI; the maintainer reviews and merges | Single maintainer: no independent human reviewer. Contributions include AI-assisted changes, reviewed by the maintainer | State this in the application and ask whether it is acceptable; recruit a second reviewer when possible; raise `required_approving_review_count` then | Owner |
| G3 | Manual approval of release signing (required for OSS) | COMPLIANT (prepared) | SignPath release-signing policy with approval; workflow waits and fails on rejection or timeout | The maintainer is also the approver | Accept as single-maintainer arrangement or add a second approver | Owner + SignPath |
| G4 | MFA for repository and SignPath accounts (Foundation criterion, owner to confirm) | NOT_VERIFIABLE | Account settings are invisible to this assessment | — | Enable GitHub 2FA (and SignPath MFA after account creation) | Owner |
| G5 | Main branch protection and release-tag protection | NON_COMPLIANT | Direct pushes on `main`'s first-parent history: `ff08610`, `e018685` (29 Nov), `1ffc2c9` (28 Nov), `c13f0dd`, `f0cfc7a` | No enforced pull-request rule | Create the rulesets in [MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md) §A4 | Owner |
| G6 | Least-privilege CI and protected secrets | COMPLIANT (prepared) | Workflows default to `contents: read`; checkout without persisted credentials; token only in `signpath-test`/`signpath-production` environment jobs; static tests in `scripts/signing/signing.test.mjs` | Environments not yet created | Create environments with reviewers and branch restrictions | Owner |
| G7 | Vulnerability reporting process | COMPLIANT | [SECURITY.md](../../SECURITY.md) private reporting | — | Confirm GitHub private vulnerability reporting is enabled | Owner |
| G8 | Dependency management | COMPLIANT | Dependabot (npm, actions); `npm audit --audit-level=high` gate (0 high/critical; 6 moderate build-time `minimatch` findings accepted until 31 March 2027, [dependency audit](../security/dependency-audit.md)); dependency review on PRs; CodeQL | Open Dependabot PR #11 fails CI | Handle separately; never merge failing updates | Owner |
| G9 | Code of conduct | NOT_APPLICABLE (not a stated SignPath requirement in the sources read) | No `CODE_OF_CONDUCT.md` | — | Optional: adopt one | Owner |

### Privacy and user disclosure

| # | Requirement | Status | Evidence | Gap | Corrective action | Responsible |
|---|---|---|---|---|---|---|
| V1 | Privacy statement on network communication (Foundation criterion, owner to confirm wording) | COMPLIANT | [PRIVACY.md](../../PRIVACY.md) (EN/FR); policy statement in [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md#privacy) | — | — | — |
| V2 | Claims match behaviour | COMPLIANT (code review) | Desktop: every renderer request not for `app://pdf-manager` is cancelled (`electron/main.cjs` `onBeforeRequest`, `electron/security.cjs`); permissions, devices, new windows and remote downloads denied; external links only on click through an allow-list. Web: same-origin fetches only (`src/components/OcrPanel.tsx`, `src/pdf/fonts.ts`); no analytics or update checks | Not runtime-verified with a network capture on clean Windows in this assessment | Optional: capture traffic during a clean-Windows smoke test ([checklist](RELEASE_SECURITY_CHECKLIST.md)) | Owner |
| V3 | Accurate signing status for users | COMPLIANT | Release filenames and titles say `UNSIGNED`; site shows per-file Authenticode status and a programme status of "preparing"; acknowledgement gated on verified signing (`scripts/site-signing.mjs`) | — | Update `website/data/code-signing.json` as the application progresses | Owner |

## Questions for the Foundation

1. Is a single-maintainer project acceptable when the author, reviewer and
   approver are the same person (with CI and PR discipline)?
2. Is Electron's non-proprietary FFmpeg build (LGPL, Chromium branding,
   includes MP3) acceptable, and must upstream DLLs stay unsigned? See the
   [FFmpeg enquiry](SIGNPATH_FFMPEG_ENQUIRY.md).
3. May the renamed Electron runtime (`PDF Manager.exe`, PDF Manager version
   resources, icon, and fuses) be signed as a project binary?
4. Is the two-request design (inner executables, then outer NSIS executables)
   acceptable under "one CI pipeline per project"?
5. Which subject will the issued certificate carry, for configuring
   `PDFM_EXPECTED_PUBLISHER`?
6. Can tag builds satisfy "allowed branch names", or should production
   signing remain on `main` only (current design)?
