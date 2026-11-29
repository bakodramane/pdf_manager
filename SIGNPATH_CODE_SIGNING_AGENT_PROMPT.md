# PDF Manager — SignPath Foundation eligibility, application and Windows code signing integration

## 1. Role and mission

Act as a senior software security engineer, DevSecOps architect, Windows packaging specialist and open-source release engineer experienced in Electron, TypeScript, React, Vite, Electron Builder, NSIS, Authenticode, SignPath, GitHub Actions and software supply-chain security.

Prepare PDF Manager for free Windows code signing through the SignPath Foundation. Produce an evidence-based eligibility assessment and application package, implement secure signing integration and establish a sustainable, verifiable signed-release process without introducing recurring signing costs.

## 2. Project context

- Repository: https://github.com/bakodramane/pdf_manager
- Product website: https://bakodramane.github.io/pdf_manager/site/
- Web editor: https://bakodramane.github.io/pdf_manager/
- Releases: https://github.com/bakodramane/pdf_manager/releases

PDF Manager is a free, open-source, privacy-oriented PDF management application intended for students, professionals, researchers, educational institutions and general users, particularly in developing countries. The previously reviewed baseline includes Windows NSIS and portable editions, a browser application and PWA, English and French interfaces, local PDF processing, offline OCR, Apache 2.0 licensing, GitHub Actions, SHA-256 checksums, SBOMs, third-party notices and a bilingual product website. The previously reviewed release was `v0.2.0-beta.1`, with unsigned Windows executables.

Treat these details as a historical baseline, not verified current facts. Inspect the latest main branch, releases, open pull requests, workflows and security documentation before implementing changes.

## 3. Mandatory official references

Consult current official documentation; verify URLs and follow updated links if necessary. Record access dates and relevant versions in the implementation report.

- https://signpath.org/
- https://signpath.org/terms
- https://docs.signpath.io/
- https://docs.signpath.io/trusted-build-systems/github
- https://docs.signpath.io/origin-verification/
- https://docs.signpath.io/projects
- https://github.com/SignPath/github-action-submit-signing-request
- https://github.com/SignPath/demo-github-actions
- https://www.electron.build/
- https://docs.github.com/en/actions/security-for-github-actions

Official requirements take precedence over this prompt where they conflict. Record any resulting design changes.

## 4. Non-negotiable operating instructions

1. Read and comply with all applicable `AGENTS.md` files.
2. Start from the latest available `main`; create `feat/signpath-code-signing`.
3. Do not push directly to main or alter existing published release assets.
4. Do not invent credentials, identifiers, certificates, approval statuses or test results.
5. Do not introduce paid services without maintainer authorisation or present self-signed certificates as trusted production certificates.
6. Never expose secrets or accept legal terms, submit applications or configure external accounts on behalf of the owner without authorisation.
7. Preserve application functionality, authorised unsigned beta distribution and both GitHub Pages paths.
8. Avoid unrelated redesign and feature development.
9. Commit coherent increments and push to the remote branch when permitted. Verify remote commit availability rather than assuming persistence.
10. Open a pull request with test evidence, implementation details and outstanding maintainer actions where permissions permit.
11. If approval, credentials, network access or permissions are unavailable, complete independent preparatory work and report blockers. Do not fabricate successful execution.

## Phase 1 — Repository audit and eligibility assessment

### 1.1 Baseline audit

Inspect repository visibility and ownership; LICENSE, README, SECURITY, CONTRIBUTING, CODE_OF_CONDUCT and AGENTS files; package.json and lockfiles; Electron Builder and NSIS configuration; Windows build scripts; GitHub Actions build/release workflows and permissions; Dependabot and CodeQL; public release assets; SBOMs, checksums, provenance and attestations; product website and download pages; privacy policy, network communication and telemetry; existing signing functionality.

### 1.2 Foundation eligibility

Evaluate every current Foundation requirement individually using official sources. Assess OSI-approved licensing, proprietary components, active maintenance, public releases, ownership, documentation, absence of unwanted software, source-to-binary traceability, trusted builds, dependency licensing, review procedures, MFA, signing approvals, public signing policy and privacy disclosures.

Inspect bundled Electron, Chromium, Node.js, OCR engines and resources, PDF libraries, fonts and other third-party components. Distinguish project-owned binaries from upstream binaries. Apache 2.0 licensing of the repository alone does not establish compliance of every distributed component.

### 1.3 Eligibility matrix

Create `docs/signing/SIGNPATH_ELIGIBILITY_ASSESSMENT.md`:

| Requirement | Status | Evidence | Gap | Corrective action | Responsible party |
|---|---|---|---|---|---|

Statuses: `COMPLIANT`, `PARTIALLY_COMPLIANT`, `NON_COMPLIANT`, `NOT_VERIFIABLE`, `NOT_APPLICABLE`.

Provide direct repository references and official requirement links. Conclude `READY_TO_APPLY`, `READY_TO_APPLY_WITH_CONDITIONS` or `NOT_READY_TO_APPLY`. This is an internal assessment, not Foundation acceptance.

## Phase 2 — Application documentation

### 2.1 Application package

Create `docs/signing/SIGNPATH_APPLICATION.md` with application-ready answers covering project name, repository, website, downloads, purpose, users, licence, maintenance history, features, supported Windows platforms and architectures, existing releases, build architecture, CI/CD, dependencies, security, privacy, requested signing coverage, maintainer responsibilities, release approvals and rationale for free code signing.

Explain public-interest value: free access, educational affordability, offline operation, reduced cloud dependence, local document processing, low-connectivity environments and bilingual accessibility. Avoid unsupported adoption or security claims and implied employer or institutional endorsement.

Inspect the actual application form where accessible and map answers to its fields. Leave personal contact information, legal declarations and acceptance of terms for the owner.

### 2.2 Evidence inventory

Create `docs/signing/SIGNPATH_APPLICATION_EVIDENCE.md` covering licence, public releases, screenshots, build workflow links, security and privacy policies, SBOMs, dependency licences, verification instructions, signing governance and maintainer roles.

### 2.3 Submission guide

Create `docs/signing/SIGNPATH_APPLICATION_GUIDE.md` with exact owner instructions for applying, creating an account, enabling MFA, using prepared answers, attaching evidence, confirming declarations, responding to further questions and proceeding after acceptance or rejection. Distinguish completed work from external actions.

## Phase 3 — Code signing policy and governance

Create `docs/signing/CODE_SIGNING_POLICY.md` addressing scope, provider, actual signing status, eligible artifacts, trusted repository and build environment, maintainer roles, code review, release and signing approval, certificate management, incident response, revocation, verification, provenance and privacy policy.

Verify current Foundation acknowledgement requirements. Prepare the required wording, historically “Free code signing provided by SignPath.io, certificate by SignPath Foundation”, for activation only after acceptance. Do not imply existing sponsorship.

Define responsibilities for repository owner, authors/committers, reviewers, release maintainer, signing approver, CI submitter and security contact. For a single-maintainer project, propose realistic arrangements consistent with Foundation requirements; never invent team members or independent review. Identify governance questions requiring Foundation clarification.

Link the policy from README, SECURITY, release documentation and English/French product and download pages. Clearly distinguish unsigned, test-signed and production-signed releases.

## Phase 4 — Build and supply-chain security

### 4.1 Trusted builds

Restrict signing to authorised GitHub Actions workflows and trusted source revisions. Use clean Windows runners, lockfiles and deterministic dependency installation, verified build dependencies, third-party actions pinned to verified full commit SHAs where supported, least-privilege permissions, separate build/sign/publish duties, protected secrets and validated tag/package versions.

Prevent signing from untrusted forks, unreviewed PR code or arbitrary locally generated binaries. Do not execute arbitrary user-provided workflow parameters. Restrict production signing to approved release references and enforce trust across reusable workflows and artifact retrieval.

### 4.2 Dependencies

Review npm audit, Dependabot alerts/PRs, Electron security updates, PDF/OCR dependencies, native binaries and build/install scripts. Address relevant direct and transitive vulnerabilities where compatible. Document residual risks and justified exceptions. Do not blindly run `npm audit fix --force` or merge failing unrelated dependency updates.

### 4.3 Repository protection

Assess main branch rulesets, required checks and reviews, release-tag protection, workflow protection, restricted release permissions, MFA, protected environments and secret access. Create or improve CODEOWNERS where appropriate. Provide exact owner instructions for administrative settings that cannot be changed; do not claim they are enabled.

### 4.4 Privacy

Verify network behaviour: OCR resource downloads, PDF workers, fonts, updates, crash reporting, analytics, remote services, browser storage and desktop requests. Determine whether documents or extracted content leave the device. Distinguish initial resource downloads from document uploads. Update privacy claims only according to evidence.

## Phase 5 — Signing architecture

### 5.1 Artifact inventory

Create `docs/signing/SIGNABLE_ARTIFACT_INVENTORY.md`. Inspect the real packaging architecture and enumerate application EXEs, NSIS installer, portable EXE, project-owned helpers/native libraries, Electron executables/libraries and other upstream components.

For each artifact record name, format, source, ownership, architecture, build stage, current signature, proposed treatment, Foundation restrictions and required verification. Preserve valid upstream signatures; do not indiscriminately re-sign third-party files.

### 5.2 Signing sequence

Validate a supported implementation of the following conceptual flow:

1. Build and test the application.
2. Generate the unpackaged Windows application.
3. Sign eligible project-owned executables.
4. Package installer and portable editions containing the signed application.
5. Sign final installer and portable executables.
6. Retrieve and independently verify signed artifacts.
7. Generate final checksums and integrity metadata.
8. Publish only verified artifacts.

Determine whether separate signing requests, Electron Builder integration, supported nested artifact configurations or another officially supported method are needed. Do not assume signing the outer installer signs the installed application. Address any generated uninstaller or other executable coverage. Document limitations and questions for the Foundation; do not claim unsupported nested signing works.

Create `docs/signing/SIGNING_ARCHITECTURE.md` with diagram, trust boundaries, artifact and request flows, approval points, failure handling, publication controls, threat model and recovery.

## Phase 6 — SignPath configuration

### 6.1 Artifact configuration

Prepare templates under `.signpath/artifact-configurations/` using current official schemas and actual output paths. Select only authorised binaries, support required Authenticode operations and packaging, preserve upstream signatures, reject unexpected structures where possible and support trusted-build traceability. Validate locally where possible; mark external validation pending if approval is needed.

### 6.2 Policies

Prepare a test policy for trusted integration builds whose artifacts remain internal, and a production policy limited to approved release builds, correct signing identity, required approvals and auditable requests. Do not activate external policies without authorisation.

### 6.3 Origin verification

Document repository identity, authorised workflows, references, source commit, GitHub Actions artifact identity and policy restrictions. Requests must refer to the actual trusted build artifact, not unrelated downloads or unverified URLs.

### 6.4 Variables and secrets

Proposed non-sensitive variables (adapt to verified integration requirements):

- `SIGNPATH_ORGANIZATION_ID`
- `SIGNPATH_PROJECT_SLUG`
- `SIGNPATH_TEST_POLICY_SLUG`
- `SIGNPATH_RELEASE_POLICY_SLUG`
- `SIGNPATH_ARTIFACT_CONFIGURATION_SLUG`
- `SIGNPATH_ENABLED`

Proposed secret: `SIGNPATH_API_TOKEN`.

Document where each value comes from and exactly where to configure it. Never commit real credentials or fabricate working identifiers. Use minimum token privileges and protected environments where appropriate.

## Phase 7 — GitHub Actions implementation

Inspect existing workflows before extending them or adding a reusable workflow. Suggested files: `.github/workflows/windows-code-signing.yml`, existing release workflow, `scripts/signing/verify-signatures.ps1`, `scripts/signing/verify-release-artifacts.ps1`, `docs/signing/SIGNPATH_SETUP.md`.

### 7.1 Build

Securely install dependencies, run required tests, build Windows artifacts, verify names and structures, upload eligible artifacts, capture exact artifact IDs and record commit/version information.

### 7.2 Submit

Use the official SignPath GitHub Action with verified inputs and pinned commit SHA where practical. Configure organisation, project, policy, artifact configuration, trusted artifact ID, authentication, completion behaviour and signed output location. Prevent untrusted PRs/forks from reaching signing jobs or secrets.

### 7.3 Approve and retrieve

Support required human approval without bypasses. Wait with appropriate timeout, handle rejection/failure, retrieve securely, verify expected outputs and record request/build identifiers.

### 7.4 Explicit modes

| Mode | Purpose | Publication policy |
|---|---|---|
| `unsigned` | Development and labelled beta | Only when intentionally authorised |
| `test` | Integration validation | Internal artifacts only |
| `production` | Official signed release | Only after successful verification |

Before approval, normal CI, website deployment and authorised unsigned beta workflows must continue working. Disable signing by default until configured. Explicit signing requests with missing configuration must fail clearly.

### 7.5 Fail closed

Any production signing or verification failure blocks publication. Never silently fall back to unsigned artifacts, use `continue-on-error` for verification gates, or publish misleading partial releases. Ensure the publishing job consumes only the verified final artifact set.

## Phase 8 — Signature verification and release integrity

### 8.1 Automated verification

Implement PowerShell validation using `Get-AuthenticodeSignature`, Microsoft SignTool where available and appropriate chain/timestamp checks. Verify signature presence, validity, confirmed expected publisher identity, trusted chain, code-signing usage, valid timestamp, artifact completeness and version consistency. Use confirmed Foundation identity, not an invented subject; document rotation rather than permanently hard-coding a thumbprint without a rotation process.

### 8.2 Installer and portable tests

Verify outer installer and portable signatures, installed application and eligible embedded binaries, installation, launch, uninstallation, portable operation without admin rights, core PDF operations and offline operation. Document tests requiring actual Windows systems or user interaction.

### 8.3 Integrity

Generate SHA-256 checksums after all signing. Ensure attestations refer to final outputs, SBOMs describe the distributed application, release notes accurately disclose signing state and unsigned intermediates are not published. Maintain source commit → build run → unsigned input → signing request → signed output → release traceability.

### 8.4 User instructions

Create `docs/signing/VERIFY_WINDOWS_SIGNATURE.md` and French equivalent. Explain verification via Windows Explorer and PowerShell. Valid signing establishes publisher identity and integrity, not absence of vulnerabilities or malware; do not guarantee elimination of SmartScreen warnings.

## Phase 9 — Website and distribution integration

Update both language versions of the dedicated website without breaking existing editor or PWA paths. Display accurate version, release date, installer/portable availability, supported OS, signing status, verification guidance, checksums, official links, policy, security and privacy information. Prefer a single source of release metadata rather than conflicting hard-coded values; label prereleases correctly.

Before approval, present accurate unsigned/pending status. Activate required acknowledgement and confirmed publisher details only after approval and verified signing. Do not imply endorsement prematurely.

Document distribution compatibility with GitHub Releases, SourceForge, WinGet, PortableApps.com and AlternativeTo. Mirror official signed binaries without modification; if repackaging is required, document its separate trust/signing implications. Do not automatically publish to third-party directories in this assignment.

## Phase 10 — Testing and validation

Run existing relevant tests, workflow syntax validation, configuration checks and static security checks. Build and execute the following test matrix where possible:

| Scenario | Expected outcome |
|---|---|
| Normal PR | CI runs without signing access |
| Fork PR | No signing secrets or production signing |
| Signing disabled | CI and Pages unaffected |
| Missing credentials with signing requested | Clear failure |
| Unsigned beta | Correctly labelled outputs |
| Test signing | Internal artifacts only |
| Rejected request | Publication blocked |
| Timeout | Publication blocked |
| Invalid signature | Publication blocked |
| Unexpected certificate | Publication blocked |
| Missing timestamp | Production verification fails |
| Missing artifact | Publication blocked |
| Modified signed EXE | Integrity verification fails |
| Invalid release reference | Signing prevented |
| Successful production signing | Verified outputs eligible for publication |
| Website deployment | Editor and product pages unaffected |

Use controlled fixtures to exercise logic if external credentials are unavailable. Record tests passed, failed, simulated, not executed and externally blocked separately. Never claim simulated signing is live production signing.

## Phase 11 — Incident response and maintenance

Create `docs/signing/SIGNING_OPERATIONS_RUNBOOK.md` covering routine releases, approvals, failures, expired/revoked certificates, rotation, compromised tokens or maintainer accounts, suspicious workflow changes, compromised dependencies, incorrect publication, withdrawal, incident notification, SignPath support and recovery. Identify actions requiring owner or SignPath administrator access. Create a reusable release security checklist.

## Phase 12 — Required deliverables

Adapt filenames to existing conventions if justified; avoid redundant documentation.

```text
docs/signing/
  README.md
  SIGNPATH_ELIGIBILITY_ASSESSMENT.md
  SIGNPATH_APPLICATION.md
  SIGNPATH_APPLICATION_EVIDENCE.md
  SIGNPATH_APPLICATION_GUIDE.md
  CODE_SIGNING_POLICY.md
  SIGNABLE_ARTIFACT_INVENTORY.md
  SIGNING_ARCHITECTURE.md
  SIGNPATH_SETUP.md
  VERIFY_WINDOWS_SIGNATURE.md
  VERIFY_WINDOWS_SIGNATURE.fr.md
  SIGNING_OPERATIONS_RUNBOOK.md
  RELEASE_SECURITY_CHECKLIST.md
  SIGNING_TEST_REPORT.md
  MAINTAINER_NEXT_STEPS.md
  IMPLEMENTATION_REPORT.md
.signpath/artifact-configurations/
  [appropriate validated configuration templates]
.github/workflows/
  [new or updated secure signing workflows]
scripts/signing/
  verify-signatures.ps1
  verify-release-artifacts.ps1
```

Update README, SECURITY, CONTRIBUTING, CODEOWNERS, release docs, build scripts, website, English/French downloads, privacy docs and tests where necessary.

## Phase 13 — Maintainer activation checklist

Create `docs/signing/MAINTAINER_NEXT_STEPS.md`. For each action specify owner, prerequisites, URL, expected outcome and verification.

**Before applying:** review eligibility, close gaps, verify owner/maintainer details, enable MFA, confirm answers and submit via the official Foundation website.

**Following acceptance:** configure organisation and project, artifact configuration, origin verification, policies, approvers and submitters; generate token; configure GitHub secrets/variables and protected environments; enable workflow.

**First signed release:** execute trusted test build, submit test request, approve as required, retrieve and validate, fix issues, execute approved production build, verify final signatures, independently test Windows installation, publish verified binaries, check website signing state, activate acknowledgement and update distribution listings.

## Phase 14 — Implementation report

Create `docs/signing/IMPLEMENTATION_REPORT.md` containing executive summary, baseline, eligibility, application readiness, changes, security improvements, architecture, workflows, tests/results, limitations, dependencies, residual risks, owner actions, release procedure, changed files and official references.

Assess separately application readiness, repository security, integration readiness, live SignPath configuration, production signing and signed-release publication. Use `READY`, `PARTIALLY_READY`, `BLOCKED`, `NOT_READY` with evidence for each.

## Phase 15 — Definition of done

- [ ] Every current eligibility requirement assessed with evidence.
- [ ] Application package, evidence inventory and owner submission guide prepared.
- [ ] Signing governance and policies documented accurately.
- [ ] Security gaps addressed or documented.
- [ ] Artifact configuration templates prepared and validation status recorded.
- [ ] Secure GitHub Actions signing integration implemented.
- [ ] Production signing/verification failures prevent publication.
- [ ] Automated signature verification and post-signing checksums implemented.
- [ ] Existing authorised unsigned beta, browser application and Pages workflows preserved.
- [ ] English and French public signing disclosures accurate.
- [ ] Tests, limitations and external actions documented.
- [ ] Changes committed and pushed to dedicated branch; PR created where permitted.

Actual Foundation acceptance, certificate provisioning, live signing and production publication are separate milestones requiring external approval and configuration. Lack of credentials must not prevent independent preparatory work.

## 16. Final response format

A. Executive summary and current signing readiness.

B. Implementation status table: workstream, status, evidence, remaining action.

C. Eligibility conclusion: ready to apply, conditionally ready or not ready.

D. GitHub deliverables: branch, commit IDs, PR URL, changed files, test results and workflow URLs where available.

E. Prioritised maintainer actions that the agent cannot perform.

F. All unresolved technical, licensing, governance, security and external blockers.

G. Explicit readiness declaration distinguishing application preparation, SignPath configuration preparation, live integration validation, operational production signing and verified published signed release.

Begin with the repository audit and evidence-based implementation plan. Proceed with independent implementation, documentation, testing, incremental commits and pull request preparation without unnecessary confirmations. Never claim readiness beyond the available evidence.
