# Product website implementation

Base and published beta tag commit: `34c89e6b326ead6e7e0f66a86c09ca52636d3a1b`. The editor remains at the Pages project root. The product site uses `site/` and `site/fr/` in a separate Pages assembly.

| Milestone | Scope |
| --- | --- |
| M0 | Confirmed source and tag, live editor HTTP 200 and noindex metadata, Pages deployment SHA `1ffc2c901420d50c81803d801eb62f1238aa3d80`, and release workflow failure. |
| M1 | Bilingual static build, isolated Pages assembly and verified release snapshot. Five deterministic metadata checks passed. |
| M2 | Completed copy, responsive design, actual English and French editor captures, SEO and automated accessibility checks. Chromium and Firefox exercised the production-like assembly. |
| M3 | Legacy interception reproduced and updated only after explicit activation. Verified the saved PDF, site/cache isolation, offline packs, selective reset, and non-deploying CI configuration. |
| M4 | Validate the full build, document deployment and rollback, and open a reviewable PR. |

All seven downloaded release assets matched GitHub's sizes and SHA-256 digests. The six payloads also matched the downloaded checksum manifest. Windows Authenticode reported `NotSigned` for both executables. The binaries were inspected without running them. The tag workflow's final draft step reported that the published release already exists and refused to modify it. The preceding release build jobs succeeded.
