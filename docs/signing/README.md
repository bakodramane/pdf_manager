# Windows code signing

**Status (29 November 2026):** Windows releases are **unsigned**. A
SignPath Foundation application is **prepared but not submitted**. The
signing pipeline is implemented and **disabled**; it has not run against
SignPath. No certificate, credential or approval exists.

| Readiness area | Status |
|---|---|
| Application preparation | `READY` — owner conditions listed in the assessment |
| Repository security | `PARTIALLY_READY` — branch protection and MFA are owner settings |
| Integration readiness | `PARTIALLY_READY` — implemented and statically tested; Windows run of the signing path needs SignPath |
| Live SignPath configuration | `BLOCKED` — requires Foundation acceptance |
| Production signing | `NOT_READY` |
| Signed-release publication | `NOT_READY` |

Details and evidence: [implementation report](IMPLEMENTATION_REPORT.md).

## For users

- [Verify a Windows download](VERIFY_WINDOWS_SIGNATURE.md) ·
  [Vérifier un téléchargement Windows](VERIFY_WINDOWS_SIGNATURE.fr.md)
- [Code signing policy](CODE_SIGNING_POLICY.md)

## For the maintainer

1. [Eligibility assessment](SIGNPATH_ELIGIBILITY_ASSESSMENT.md) — conclusion and conditions
2. [Application answers](SIGNPATH_APPLICATION.md), [evidence](SIGNPATH_APPLICATION_EVIDENCE.md), [submission guide](SIGNPATH_APPLICATION_GUIDE.md)
3. [Activation checklist](MAINTAINER_NEXT_STEPS.md) — every owner action in order
4. [SignPath setup](SIGNPATH_SETUP.md) — variables, secrets, environments, policies
5. [Operations runbook](SIGNING_OPERATIONS_RUNBOOK.md) and [release security checklist](RELEASE_SECURITY_CHECKLIST.md)

## Technical reference

- [Signing architecture](SIGNING_ARCHITECTURE.md) and [artefact inventory](SIGNABLE_ARTIFACT_INVENTORY.md)
- [Test report](SIGNING_TEST_REPORT.md)
- Code: [`windows-code-signing.yml`](../../.github/workflows/windows-code-signing.yml),
  [`release.yml`](../../.github/workflows/release.yml),
  [`build/sign.cjs`](../../build/sign.cjs),
  [`scripts/signing/`](../../scripts/signing),
  [`.signpath/`](../../.signpath)
