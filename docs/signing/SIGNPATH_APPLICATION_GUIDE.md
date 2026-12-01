# How to apply to the SignPath Foundation (owner guide)

## Already done in this repository

- Eligibility self-assessment: [SIGNPATH_ELIGIBILITY_ASSESSMENT.md](SIGNPATH_ELIGIBILITY_ASSESSMENT.md)
  (conclusion: ready to apply with conditions).
- Prepared answers: [SIGNPATH_APPLICATION.md](SIGNPATH_APPLICATION.md);
  evidence links: [SIGNPATH_APPLICATION_EVIDENCE.md](SIGNPATH_APPLICATION_EVIDENCE.md).
- Public code signing policy, verification guides (EN/FR), website status
  block, disabled-by-default signing workflow and SignPath templates.

## Only you can do this

Nothing below has been done. Do not let anyone else submit, accept terms or
create accounts for you.

1. **Merge the pull request** that adds `docs/signing/`, then run
   *Deploy web edition (GitHub Pages)* so the website shows the signing
   status block. Check both <https://bakodramane.github.io/pdf_manager/site/>
   and `/site/fr/`.
2. **Read the current terms** at <https://signpath.org/terms> and the
   application page linked from <https://signpath.org/>. Compare every
   condition with the "Foundation criteria" rows of the assessment. If the
   terms require different wording or sections in the code signing policy,
   update `docs/signing/CODE_SIGNING_POLICY.md` first.
3. **Enable two-factor authentication** on GitHub
   (<https://github.com/settings/security>). Keep recovery codes offline.
4. **Protect `main`** as described in
   [MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md#a4-protect-main-and-release-tags),
   and stop pushing directly to `main`.
5. **FFmpeg** (assessment row L4): the non-proprietary build is now shipped
   ([ADR-001](../decisions/ADR-001-ffmpeg-codec-compliance.md)). Review and
   send the [FFmpeg enquiry](SIGNPATH_FFMPEG_ENQUIRY.md) with your application.
6. **Open the application form** from <https://signpath.org/> and fill it
   using [SIGNPATH_APPLICATION.md](SIGNPATH_APPLICATION.md). Replace every
   `<<OWNER: …>>` placeholder. Use your own contact details.
7. **Attach or link evidence** from
   [SIGNPATH_APPLICATION_EVIDENCE.md](SIGNPATH_APPLICATION_EVIDENCE.md).
   Link the code signing policy and privacy policy URLs on `main`.
8. **Answer honestly** about governance: one maintainer; no independent
   reviewer yet; AI-assisted contributions reviewed by you. Include the
   [questions for the Foundation](SIGNPATH_ELIGIBILITY_ASSESSMENT.md#questions-for-the-foundation).
9. **Read and confirm the declarations** yourself. Submit.
10. **Record the submission**: set `website/data/code-signing.json` to
    `"status": "applied"` with today's date in a pull request, merge and
    redeploy Pages. Keep the submission confirmation e-mail.

## Responding to questions

Reply from the address you used to apply. Point to files on `main` rather
than attaching copies. If asked to change something (for example the policy
wording, the ffmpeg build or roles), make the change through a pull request
and send the merged link.

## If accepted

1. Record the acceptance e-mail; set `code-signing.json` status to
   `accepted` (not `active`), merge and redeploy Pages.
2. Create your SignPath account with MFA and follow
   [SIGNPATH_SETUP.md](SIGNPATH_SETUP.md).
3. Follow [MAINTAINER_NEXT_STEPS.md](MAINTAINER_NEXT_STEPS.md) parts B and C
   (test signing, first production release, then acknowledgement).

## If rejected or deferred

1. Keep the status at `preparing` (or return it there) and keep shipping
   clearly labelled unsigned betas; nothing in the repository depends on
   acceptance.
2. Record the reasons in an issue; address fixable gaps (governance,
   maturity, components) and re-apply when the Foundation allows.
3. Alternatives that cost money (commercial OV/EV certificates, cloud
   signing services) need an explicit decision by you; the provider-neutral
   `signtool` route in `release.yml` can use them without code changes.
