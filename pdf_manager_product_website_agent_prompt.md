# PDF Manager — Dedicated bilingual product website
## Comprehensive implementation brief for Codex or another coding agent

**Repository:** https://github.com/bakodramane/pdf_manager  
**Reference snapshot:** 29 November 2026 (Europe/Rome)  
**Suggested branch:** `feat/dedicated-product-website`  
**Deliverable:** A tested, reviewable pull request; do not merge, publish or deploy without explicit maintainer approval.  
**Language:** British English for English copy and documentation; idiomatic French for the French website.

---

## 1. Assignment and success definition

Act as a senior front-end engineer, UX designer, accessibility specialist, technical writer, SEO engineer and GitHub Pages release engineer. Build a polished, lightweight, bilingual **official product website** for PDF Manager, separate from the PDF editing interface. The website must make it easy for a non-technical visitor to understand the product, open the web editor, choose the appropriate Windows edition, understand the beta/signing status, verify downloads, get help and learn how to use the application.

PDF Manager is an independent, Apache-2.0-licensed, free and open-source project intended for students, educators, researchers, professionals, small businesses, NGOs and public administrations worldwide, including users with slow or expensive internet and limited computing resources. Its differentiators are local document processing, offline functionality, English/French support, OCR and no mandatory account or payment. The website must be professional without implying corporate sponsorship, institutional endorsement, audited security or feature parity with commercial PDF editors.

The primary conversion is **Open web editor**. The secondary conversion is **Download a Windows beta** with clear signing status and file sizes. The tertiary goals are documentation, feedback, and contributions. Do not add analytics to measure conversions.

Use free public GitHub infrastructure and existing repository conventions. No hosting subscription, paid domain, database, server-side API, account system, advertising, tracking, external font service or third-party embed is required. Keep the product website maintainable by one volunteer maintainer.

## 2. Verified reference snapshot — re-check before editing

The following observations were retrieved from GitHub before drafting this brief. They are a baseline, not a substitute for inspecting the actual current checkout and public deployment.

| Item | Observed status |
|---|---|
| Default branch | `main` |
| Reference main SHA | `34c89e6b326ead6e7e0f66a86c09ca52636d3a1b` |
| Latest merged PR at snapshot | [#9: Fix release asset selection, validation and draft safety](https://github.com/bakodramane/pdf_manager/pull/9) |
| Package version | `0.2.0-beta.1` |
| License | Apache-2.0 |
| Public release | [`v0.2.0-beta.1`](https://github.com/bakodramane/pdf_manager/releases/tag/v0.2.0-beta.1), non-draft, prerelease=true, published 28 Nov 2026 at 23:03:09 UTC (29 Nov 00:03 Rome time) |
| CI on reference SHA | [Success](https://github.com/bakodramane/pdf_manager/actions/runs/46159286905) |
| CodeQL on reference SHA | [Success](https://github.com/bakodramane/pdf_manager/actions/runs/46159286830) |
| Manual release preparation | [Success](https://github.com/bakodramane/pdf_manager/actions/runs/46191681224) |
| Latest observed Pages deployment | [Success](https://github.com/bakodramane/pdf_manager/actions/runs/46153350016), from `1ffc2c901420d50c81803d801eb62f1238aa3d80`, not the reference main SHA |
| Live editor URL | Expected `https://bakodramane.github.io/pdf_manager/`; deployment succeeded, but direct public HTTP/browser verification was unavailable during this review. Verify using a real browser or approved HTTP client. |
| Tag-triggered release workflow | [Failure](https://github.com/bakodramane/pdf_manager/actions/runs/46199681183), at the final Create DRAFT release step; preceding checks, builds, checksums/provenance job steps need log inspection before attributing the precise cause. |
| Repository homepage field | Not set at the reference snapshot |
| Release docs | `docs/release/` restored by PR #9; inspect actual files and reuse them |
| Windows signing | Released filenames explicitly `UNSIGNED`; do not infer a valid Authenticode signature |

The release failure occurred after the successful manual release and publication. The existing-release guard intentionally refuses to replace published releases; this is a plausible explanation, not a verified log diagnosis. Inspect the job log if accessible, record the exact reason, and propose a separate minimal follow-up if appropriate. Do not weaken guards, delete releases/tags, rerun publication, or mix release repair with the website implementation unless demonstrably necessary and authorised.

### 2.1 Public release assets

Release base URL: `https://github.com/bakodramane/pdf_manager/releases/download/v0.2.0-beta.1/`

| Exact filename | Bytes | SHA-256 from GitHub API metadata |
|---|---:|---|
| `PDF-Manager-0.2.0-beta.1-portable-UNSIGNED.exe` | 111928589 | `9711020dc9159bc3e1c6b3ef5acaa57430500a072d92f3392eecf2e86ed1109e` |
| `PDF-Manager-0.2.0-beta.1-Setup-UNSIGNED.exe` | 124197602 | `eaef38f73644bacdb12d6925b41aae288ac0bb5bb4ba6c7bc52d6fa17e73b631` |
| `PDF-Manager-0.2.0-beta.1-web.zip` | 13374655 | `233c6588ae6227abeb0c5c4c3d30f9c591d5454dded13874740b0510d7a04941` |
| `PDF-Manager-0.2.0-beta.1-sbom-build-tree.cdx.json` | 1184400 | `6bb232e4002ffae2eee61b73f6b7c648370b93ec9dd442ddc4ac98021a1fb0f9` |
| `PDF-Manager-0.2.0-beta.1-sbom-shipped.cdx.json` | 90240 | `1a5585202be077a6533507352500046784328a165687fb19feb59e79ed3b7b98` |
| `PDF-Manager-0.2.0-beta.1-THIRD-PARTY-NOTICES.txt` | 313848 | `099028afaf7577e45a13e5b93a6424c612d8fb048350676c86fa622171f564bd` |
| `SHA256SUMS.txt` | 666 | `bafa6f63919aff757213b7c5eb684276f08a2b561886b0e12b98f367c26d6406` |

These are metadata observations, not independent verification of downloaded bytes. Re-query release metadata, fetch and parse the checksum manifest, compare the names and digests, and perform byte-level verification where feasible. Record what has and has not been verified. Do not unnecessarily download hundreds of megabytes on every CI run. Never guess asset names or hash values. Do not use `/releases/latest` as a beta selector: GitHub's latest stable endpoint may exclude prereleases.

### 2.2 Technical context to inspect

- `AGENTS.md`, `README.md`, `README.fr.md`, `CHANGELOG.md`, `PRIVACY.md`, `SECURITY.md`, `SUPPORT.md`, `LICENSE`, `CONTRIBUTING.md` and nested instructions.
- `package.json`, `package-lock.json`, `.nvmrc` (Node 24 LTS at snapshot; respect the actual supported engine), `vite.config.ts`, `index.html`, `src/`, `public/`.
- `.github/workflows/pages.yml`, `ci.yml`, `release.yml`, `codeql.yml`, `scripts/release-assets.mjs`, `scripts/draft-release.mjs`, `scripts/release.test.mjs`, `docs/release/`, `docs/distribution/`, `docs/distribution-readiness.md`.
- `scripts/sw-template.js`, service-worker registration/update/offline code in `src/`, `public/manifest.webmanifest`, `scripts/serve-dist.mjs`, `playwright.config.ts`, `e2e/web*.spec.ts`, `e2e/electron*.spec.ts`.
- `electron-builder.yml`, `electron/main.cjs`, `electron/security.cjs`, `scripts/third-party-notices.mjs` and bundled package reporting.

Important current architecture: React/TypeScript/Vite editor, `base: './'`, Vite `dist/` shared by Electron and the standalone browser ZIP. The editor's `index.html` has `noindex, nofollow`. The Pages workflow uploads `dist/` and is manual. The editor service worker is generated by Vite, precaches the app shell and returns cached `index.html` for all navigation requests within its scope. Manifest start URL and scope are `./`. The production editor CSP is derived from Electron's security policy. Do not disrupt these properties inadvertently.

## 3. Architecture and URL decision

### 3.1 Required default: preserve the editor's existing entry point

Implement the website in the **same repository** using a dedicated static source directory (proposed `website/`) and a Pages-only assembled output directory (proposed `pages-dist/`). Exact source names may follow existing conventions. Prefer semantic static HTML/CSS with a minimal dependency-free Node generator for bilingual pages and release metadata. Use vanilla JavaScript only for enhancements that require it; do not load React, PDF.js, Tesseract, Electron or OCR models on the marketing website. Reuse the existing app icon and design vocabulary, not the editor's full runtime.

| URL under the existing Pages project | Purpose |
|---|---|
| `/pdf_manager/` | Existing editor, PWA entry and old bookmarks — preserve |
| `/pdf_manager/site/` | Official English product website (canonical default) |
| `/pdf_manager/site/fr/` | French product website |
| `/pdf_manager/site/download/` and `/pdf_manager/site/fr/telechargement/` | Optional separate download/help pages if useful; otherwise accessible sections on each landing page |
| `/pdf_manager/site/404.html` or project-level `404.html` | Optional useful bilingual not-found page, without hijacking editor routes |

The canonical English landing page is `https://bakodramane.github.io/pdf_manager/site/` and French is `https://bakodramane.github.io/pdf_manager/site/fr/`, **proposed until deployed and verified**. Use real static directory indexes and ordinary links. Make the official website link prominent in both READMEs and suggest the maintainer set the repository's About homepage to the verified landing URL. Do not change `package.json` homepage or Electron external-link allow-list unless there is a justified, tested need. A web-only link back to the site is optional and must not introduce an Electron navigation/network capability.

Alternative future architecture (not this task): an independent product-site repository on a distinct Pages path or host, or moving the editor to `/app/` and serving the site at the project root. Both entail deployment, migration and/or PWA identity decisions; do not create another repository, change the root URL, set a custom domain, or modify an existing personal website without approval. If the same-repo design cannot safely coexist with legacy workers, present a separate-path repository alternative with evidence rather than implementing a risky migration.

### 3.2 Build isolation — mandatory

- Keep `npm run build`, desktop packaging, release web ZIP, SBOM/third-party notice scope and `dist/` semantics intact. Only a minimal, security-reviewed editor SW adjustment is expected for route isolation.
- Add a `build:site` script and `build:pages` orchestration (names proposed): build existing editor, generate static product pages, then copy editor output unchanged into a separate Pages-only staging directory and add website files under `site/`.
- Use cross-platform Node filesystem APIs; do not rely on shell-specific `cp`/`rm`. Guard against unsafe deletion, path escape, symlinks, accidental overwriting of app files, stale outputs and collisions. Ignore generated directories in `.gitignore`. Do not commit dist, node_modules, generated large binaries or screenshots of confidential PDFs.
- Ensure `website/` is not included through Vite `public/`, the Electron packager, the app precache list or standalone web ZIP. Confirm output isolation with tests. Avoid mutating app assets after the Vite hash/precache generation.
- Serve the Pages assembly with a local test server supporting `/pdf_manager/` and an arbitrary alternate base path, correct MIME types, directory indexes and genuine 404s; preserve existing test server security.
- Change Pages workflow upload path to the Pages-only output after checks. Retain manual deployment, restricted job permissions, pinned actions and environment protection. No automatic public deployment on every PR/merge. PR checks must build/test the website without deploying it.

### 3.3 Critical PWA and service-worker compatibility

Current `scripts/sw-template.js` intercepts **all in-scope navigation** and substitutes cached editor `index.html`. Simply copying `/site/` into the deployed tree will make the website fail for users with an installed/active worker. Implement and test explicit route isolation:

1. Before `event.respondWith`, bypass requests for the exact site route and its subtree (including `site`, `site/`, French pages, and local marketing assets; use safe URL/path matching, not an ambiguous prefix such as `site-other`). Keep site navigation and files network/browser handled, not editor-shell fallbacks or OCR/runtime cache entries. Do not add broad origin-wide caching or relax the existing origin checks.
2. Keep editor navigation and offline behaviour unchanged; the marketing site must not register its own service worker or reuse the editor manifest. Preserve the installed app's URL, manifest ID semantics, start URL, scope, storage and offline controls. If an old cached SW can still intercept `/site/`, demonstrate the supported transition: test a previously installed worker (fixture of the prior production behaviour), update detection, user-controlled reload/activation, then access the site. Never force-close the editor, auto-reload unsaved documents, delete all origin caches or unregister unrelated service workers.
3. Be explicit about residual limitations: an existing browser with the old worker may continue to see the editor when navigating directly to `/site/` until the new worker activates. A new visitor without the old worker should reach the product site immediately. Provide a short bilingual upgrade/reload support note in the README and release/deployment guide; the GitHub README remains an external fallback. If a safe transition cannot be tested, classify deployment as conditionally ready or blocked and propose an isolated host/path outside the existing scope.
4. Confirm that browser cache cleanup and the existing Remove offline data action only affect intended app caches; never store marketing navigation, documents, OCR text, signature images or outputs in caches. Confirm site HTML/CSS/images load independently of the editor and do not initiate OCR or worker downloads.
5. Keep the editor CSP intact. Add an appropriate separate restrictive site CSP (static meta policy where headers are unavailable). Avoid inline script, external JS, third-party resources and unsafe directives. Do not claim meta CSP provides `frame-ancestors` protection; it does not.

## 4. Information architecture and content requirements

Build an actual website, not merely a mock-up or expanded README. Every navigation item, card, CTA and language switch must work. Both languages must have substantive parity. Keep hero and above-the-fold content concise; supporting details below can be organised as accessible anchor sections or static subpages. Do not require JavaScript for essential content or downloads.

### 4.1 Header and hero

- Official PDF Manager icon and name; compact navigation: Features, Downloads, How it works, Privacy, Help (French equivalents); language switch linking to equivalent content; GitHub link.
- Use the tagline **Your PDFs. Your device. Your privacy.** / **Vos PDF. Votre appareil. Votre confidentialité.**
- Suggested supporting copy: “A free, open-source PDF editor with offline text recognition, in English and French. Organise, edit, compress and convert your documents without uploading them.”
- Primary CTA: **Open web editor** / **Ouvrir l’éditeur web**, links to the verified existing root. Secondary CTA: **Download for Windows** / **Télécharger pour Windows**, leads to the download options and visible unsigned-beta notice. Do not force a download on page load or OS detection.
- Trust strip: Free & open source, Local processing, Offline OCR, English & French. Avoid fake reviews, download numbers, badges, endorsements, “100% secure”, “certified” or “best”.
- Show a real screenshot of the current editor using synthetic sample documents. Provide meaningful alt text and a caption with tested version/edition. Screenshots should be reproducible via an optional local script or documented process; never present speculative mock-ups as actual features.

### 4.2 Features and honest limitations

Feature cards should be concise, illustrated by local icons or images, and traceable to actual README/code/test evidence. Verify all current claims before publishing:

| Capability | Accurate scope at reference snapshot |
|---|---|
| Organise PDF pages | Merge, split, extract, reorder, rotate, insert, duplicate, delete, add blank pages and image pages |
| View and annotate | Zoom, text selection, text and signature-image annotation; not a general text-content editor |
| Fill forms | Supported AcroForm fields; not all PDF form types |
| OCR | English/French/mixed printed text, editable text output and searchable PDF; offline desktop, web resources prepared/cached first |
| Compress | Lossless/balanced/strong; savings depend on source and quality |
| Convert | Word/Excel approximate conversions, page PNG/JPEG, OCR text export; not perfect layout or table preservation |
| Mark documents | Page numbers and watermarks; no security guarantee |
| Offline | Desktop designed for offline use; browser requires initial connection and explicit OCR preparation; browser storage can be evicted |

Known limitations must be easy to find: visual signature images are not cryptographic signatures; exporting an already digitally signed PDF invalidates its signature; no secure redaction or password protection at snapshot; unsupported encrypted/XFA documents, handwriting not supported; conversion accuracy varies; existing bookmarks/accessibility tags may not survive export. PDF Manager is not a PDF sanitiser and not a substitute for secure redaction or regulated signature tools. Do not advertise planned functionality as available. If main has capabilities absent from the published beta, label them as unreleased or omit them.

### 4.3 Download centre — three clear choices

Show current version/tag, beta or stable channel, publication date (date/time zone unambiguous), official release link, and edition status. Separate web usage from downloadable packages.

| Edition | Recommended content |
|---|---|
| Web editor | Recommended for most new users, including organisations that block unsigned installers. No install; recent supported browser; offline after required resources are cached. Link directly to editor. Mobile compatibility must be tested before claiming it. |
| Windows installer (NSIS) | Windows x64 beta, per-user/no administrator elevation by design; organisation policy may still prevent installation. Current unsigned asset ~124.2 MB (decimal). Version-specific link, signing warning, checksum and installation instructions. |
| Windows portable | Windows x64 beta, no conventional installation; current unsigned asset ~111.9 MB. Not zero-footprint: extracts to temporary storage and may create Electron profile files. Link and warning, checksum and guidance. |
| Web ZIP | Advanced/self-hosting option, ~13.4 MB. Static HTTP(S) serving guidance; do not tell users to double-click `index.html` or promise offline functionality from `file://`. |

Recommend Windows 11 as the normal supported environment; if mentioning Windows 10, state compatibility is subject to testing and distinguish app compatibility from OS lifecycle/security support. Do not invent a minimum RAM or hardware requirement: document measured results if available and otherwise recommend testing low-memory machines. No native macOS/Linux/Android/iOS desktop packages at snapshot. The web editor is the cross-platform route subject to verified browser compatibility.

For the current unsigned beta, make the warning visible before or next to each executable download link, not hidden inside FAQ. Example English copy:

> **Unsigned beta for technical evaluation.** These Windows executables are not Authenticode-signed. Windows SmartScreen or your organisation may block them. Use the browser edition if you cannot verify or are not authorised to run the software. Check the published SHA-256 before use. A matching hash verifies file integrity against the published reference; it is not a guarantee of safety or publisher identity.

French:

> **Version bêta non signée, destinée aux essais techniques.** Ces exécutables Windows ne disposent pas de signature Authenticode. Windows SmartScreen ou la politique de votre organisation peut bloquer leur exécution. Utilisez la version web si vous ne pouvez pas vérifier les fichiers ou si leur exécution n’est pas autorisée. Vérifiez la somme SHA-256 publiée avant toute utilisation. Une somme identique confirme l’intégrité du fichier par rapport à la référence publiée, mais ne garantit ni son innocuité ni l’identité de son éditeur.

Do not teach users to bypass SmartScreen, antivirus, administrator or corporate security controls. Do not request acknowledgement via a client-side modal that would make download links inaccessible; visible inline warning suffices. Do not display a Store, WinGet, Scoop, SourceForge or PortableApps download/install button unless the listing and package actually exist and are verified. Future channels may be mentioned only as clearly planned, preferably in developer documentation rather than the hero.

### 4.4 Verify downloads and release notes

Include an accessible technical details block with links to `SHA256SUMS.txt`, both SBOMs, third-party notices, release notes and the actual `docs/release/verify.md` (verify path). Show per-file SHA-256 in a readable copyable/selectable format; if offering a copy button, support keyboard use, accessible feedback and ordinary text fallback. Provide PowerShell example using a file name copied from metadata:

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\PDF-Manager-0.2.0-beta.1-Setup-UNSIGNED.exe'
Get-AuthenticodeSignature -LiteralPath '.\PDF-Manager-0.2.0-beta.1-Setup-UNSIGNED.exe' | Format-List Status,StatusMessage,SignerCertificate
```

Explain hash comparison and signature status separately; unsigned releases will not have a valid trusted signature. For build provenance, link the verified release guide and use actual GitHub attestation instructions; do not claim an attestation verifies until checked. Optional command for supported GitHub CLI: `gh attestation verify <file> --repo bakodramane/pdf_manager` (adapt to actual guide, prerequisites and public availability). No automatic execution or download in the browser.

### 4.5 Getting started, use cases and support

Provide a simple illustrated three-step workflow: open the editor, choose a local document and perform a task, export/save locally. Offer short, actionable bilingual instructions for merging PDFs, compressing a scanned report, making a printed scan searchable, converting a table approximately to Excel and preparing the web app/OCR for offline use. Use actual current UI labels, real screenshots, and a warning to review OCR output (especially figures, dates and names). Explain browser first-run vs offline behaviour and cache eviction.

Use cases: students organising course notes; researchers working with scanned papers; offices combining reports; NGOs and small businesses preparing files for email; low-bandwidth users working offline. Avoid endorsements, claims about regulatory compliance, and examples that encourage sharing confidential files with third parties.

FAQ: cost/licence, internet needs, upload/privacy behaviour, browser/device support, unsigned beta, portable vs installer, OCR languages/limitations, password/redaction/digital signatures, update process (no automatic desktop updater at snapshot), where to report issues and how to uninstall/remove offline data. Link to the actual support and security policies; provide no invented contact address or unsupported response-time promise. For security reports direct users to private reporting if enabled or the repository's documented fallback; do not invite sensitive attachments or public vulnerability details.

### 4.6 Privacy, open-source and attribution

Clearly explain that local processing is the app's intended behaviour; the web host may record standard request metadata and the website uses ordinary links to external sites. No analytics, ad pixels, tracking, fingerprinting, cookies for marketing, third-party embeds, remote fonts, external runtime APIs, document upload fields, crash-report collection or data-collection forms. A local preference may be unnecessary; language switch must work through URLs, not mandatory storage. Link to `PRIVACY.md`, `LICENSE`, `SECURITY.md`, `SUPPORT.md`, `CONTRIBUTING.md`, source repository and release notes. Credit the actual author/maintainer as documented; no FAO branding or official institutional affiliation. Use only repository-owned or permissively licensed assets, with attributions where required. Do not distribute font files unnecessarily; use system fonts for the site.

## 5. Visual design and responsive UX

Design a polished software-product site that looks trustworthy and purposeful, not a generic dashboard or promotional template. Use existing icon/brand colours (editor manifest theme at snapshot `#5b4cf0`); define CSS tokens for accessible foreground/background/accent/borders/spacing. Prefer a calm neutral palette with one accent, readable typography, restrained borders, generous but not excessive spacing, clear CTA hierarchy and consistent iconography. No gradients or animation that reduce legibility; avoid large decorative imagery.

Suggested layout: compact header; two-column hero with real app screenshot on desktop and stacked mobile; trust strip; grid of key features; download cards; three-step how-to; use cases; FAQ and footer. This is a starting point, not a rigid visual mandate. Keep primary CTA visible early on small screens; avoid sticky overlays that obscure content. Include native dark/light preference only if well tested, not mandatory. Design responsive layouts for 320, 375, 768, 1024 and 1440 CSS px widths, long French translations and 200% zoom. No horizontal scrolling except deliberately contained technical tables/hashes. Use meaningful text instead of flags alone for language selection.

Use genuine screenshots captured from the current editor using synthetic fixtures, ideally English and French views where helpful. Optimise screenshots to WebP/PNG as appropriate, set explicit dimensions and responsive sizes, lazy-load below-the-fold media, and use local SVGs without untrusted markup. If screenshots cannot be captured, ship a clearly disclosed text-first design and document the missing assets; do not fabricate screenshot evidence.

## 6. Release metadata and maintenance design

Use one auditable metadata source (e.g. `website/data/release.json`) for both languages and all download displays. Include tag, version, `publishedAt`, `prerelease`, asset name, byte size, SHA-256, exact official URL, kind, signing evidence/status, source release URL and last verified date. Treat signing as an explicitly verified state independent of filename or API digest; label `unsigned`, `signed-verified`, or `unknown` conservatively. Do not infer signing from absence of `UNSIGNED`.

Implement a maintainer-controlled metadata refresh/validation script (e.g. `npm run site:release:refresh -- --tag v...` and a read-only check). Query the GitHub releases API by explicit tag or deliberately selected channel, reject drafts, enforce expected project owner/repo, HTTPS official release URLs, matching tags and asset names, positive sizes, exact 64-hex digests and consistent prerelease/version fields. Fetch and validate the checksum manifest against six listed assets for the current seven-asset contract (derive from the actual release contract for future versions); cross-check metadata digests where available. Reject duplicates, ambiguous asset selection, missing required files and mismatched digests. Strictly escape untrusted remote content; no raw HTML injection from API data. Do not expose credentials to browser or generated pages. Use optional CI token only with minimum read permissions and never log it.

**Build reproducibility:** ordinary build/PR tests must work against checked-in verified metadata and deterministic fixtures without contacting GitHub API. A manual refresh or deployment preflight may check live metadata with bounded timeouts and clear failures. On API outage, do not fabricate links or silently call an old release “latest”; preserve validated last-known metadata labelled with its verification date and provide a release-page fallback. If new metadata is incomplete, block refresh and retain the previous known-good snapshot. For actual publication, require the maintainer to confirm that promoted links still exist (or disable stale direct links). Public pages should not fetch the API on each visit. Avoid auto-publishing content or silently selecting a beta instead of stable.

Prepare a simple update process for future releases: refresh metadata, review changes, verify signing status, update screenshots/copy only if needed, build/test, submit PR, then manually redeploy. Separate website-only changes from application version bumps; show published version independently from `package.json` and Pages build SHA. The web editor may reflect a different commit/version than the downloadable beta, so avoid misleading equivalence; identify the editor version when verified.

## 7. Search, accessibility, performance and security

### Search and link sharing

Generate unique localised `<title>`, meta descriptions, absolute canonical links and reciprocal `hreflang` (`en`, `fr`, `x-default` as appropriate) for each indexable page; update `<html lang>` and use descriptive semantic headings. Provide Open Graph/social metadata using a real local share image (absolute production URL), meaningful alt text, and factual product description. Optionally add valid SoftwareApplication JSON-LD with zero-price offer, actual OS/category/version and no fabricated ratings; ensure CSP compatibility without loosening script policy. Generate a site sitemap for actual canonical product pages and document robots handling: `robots.txt` is origin-root scoped, not a project-subpath control; do not modify the shared account site. Keep editor `noindex` and marketing pages indexable. Do not submit to Search Console, directories or external systems without approval. Check all links, anchors, trailing slashes and locale alternate URLs under the project base path.

### Accessibility

Target WCAG 2.2 AA; do not claim certification. Use landmarks, one logical main heading, semantic lists/tables, skip link, labels, native links/buttons, meaningful focus styles, sufficient contrast, keyboard-only navigation, accessible menu toggles (if any), language names, descriptive link text, alt text, reduced-motion support, text zoom/reflow and non-colour-only status cues. Aim for 44×44 CSS px comfortable touch targets. Test tab order, focus visibility, mobile menu and FAQ controls, contrast, long hashes and French text. Include automated accessibility checks using existing tooling or a justified, pinned, licence-reviewed dev dependency if necessary, plus manual keyboard checks; report screen-reader tests actually conducted and any untested requirements.

### Low-bandwidth performance budgets

These are proposed engineering targets, not measured product characteristics. Aim for initial marketing HTML+CSS+JS total <=100 KiB compressed, JavaScript <=20 KiB compressed, initial page transfer <=350 KiB compressed (including above-the-fold images), and all landing-page media <=1 MiB per language. Measure and report actual raw and compressed sizes with reproducible method; allow documented exceptions only when materially justified. No app bundles, OCR models or large downloads on page load. Use system fonts, optimised images, caching-compatible filenames, no autoplay/video, no external resource hints to third parties. Test using a mobile viewport and simulated slow connection/CPU where feasible; Lighthouse targets: performance >=90, accessibility >=95, best practices >=90, SEO >=95 on the public-like marketing build if a reproducible local run is possible; record tool/version/settings and treat variable scores as diagnostics, not proof of compliance. Do not claim real-user Core Web Vitals without field data.

### Security and privacy

Keep editor/Electron CSP and security boundary unchanged apart from the narrow SW route bypass. Static site CSP should permit only necessary self-hosted content; no `unsafe-eval`, no remote scripts or permissive wildcard origins. All download links must target the exact validated official repo release, with safe URL handling. Use `rel=noopener noreferrer` when opening external tabs, or prefer ordinary same-tab links. Validate generated paths/URLs/metadata; escape all text. No embedded secrets, admin APIs, data upload, service-worker-driven marketing caching, externally loaded images, remote trackers, or dependencies added for trivial UI. Preserve licence notices and SBOM accuracy. Explicitly test that website loading generates no third-party requests; outbound links activated by the visitor are distinct from background tracking. Avoid absolute `/assets/` or root-relative paths that break the Pages project subpath.

## 8. Tests, CI and acceptance criteria

Use existing scripts where applicable (`npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, existing Playwright projects). Respect Node version, Poppler prerequisites (development/testing only), browser setup, Electron download integrity and existing security checks. Never bypass TLS, disable existing security controls or hide failures. Run targeted website tests first, then applicable full checks. If runner/platform/network unavailable, provide exact blockers and maintainer validation instructions. Do not mark unsupported tests passed.

Add a site-specific test suite integrated into non-deploying PR CI. Use deterministic fixtures for release metadata and a local production-like Pages assembly. Consider a dedicated Playwright project so existing editor/Electron tests still target plain `dist/`; use distinct ports and servers. Include negative tests and document test names/results.

| ID | Required acceptance evidence |
|---|---|
| A01 | English and French static entry points return 200 at project subpath, direct deep links and trailing-slash navigation work; meaningful content available without JS. |
| A02 | All CTAs, language links, nav anchors and footer links resolve to intended destinations; no unverified future distribution links. |
| A03 | Opening the existing root URL still opens the editor; old bookmark, existing manifest, editor UI, import/edit/export and offline shell behaviour unchanged. |
| A04 | With new editor SW active, visiting `/site/`, French route and site assets returns marketing content, never app-shell HTML; verify no marketing asset entries in editor caches. |
| A05 | Legacy worker fixture reproduces old interception and demonstrates safe transition via user-controlled update/reload. No forced reload, loss of current document or unsafe cross-origin cache cleanup. Document residual old-worker caveat. |
| A06 | Offline editor and prepared EN/FR OCR, user-controlled updates and Remove offline data continue to work; existing PWA tests pass. Marketing page does not fetch OCR models. |
| A07 | All seven current public assets reflected correctly, beta and unsigned status visible, exact filenames/sizes/digests and checksum link derived from shared metadata; validate against actual public metadata and manifest when network available. |
| A08 | Tests reject draft release, wrong owner, malformed URL, duplicate or missing asset, invalid hashes, mismatched manifest, unsigned/unknown signing status mislabel, and untrusted HTML in metadata; stable vs beta selection explicitly tested. |
| A09 | API unavailable/stale metadata path behaves predictably; no fabricated current release or silent link replacement; build remains reproducible offline from valid snapshot. |
| A10 | All core content bilingual with correct language metadata; canonical/hreflang reciprocal, editor remains noindex; no made-up features or support claims. |
| A11 | Keyboard navigation, focus, contrast and mobile layouts verified at target widths and 200% zoom; no unexpected overflow; automated accessibility results plus manual test notes. |
| A12 | Site loads no third-party requests, trackers, editor runtime, WASM or OCR resources; restrictive site CSP and original app CSP verified; performance report includes actual transfer budgets. |
| A13 | Pages staging contains unchanged editor build plus site; standalone `dist/`, web release ZIP and Electron package inputs contain no marketing pages/assets. Existing release asset and SBOM tests pass. |
| A14 | Non-deploying site checks run in CI, manual Pages workflow uses correct staging output and existing permissions; no publication or public deployment performed by agent. |
| A15 | Documentation, real screenshots or explicitly disclosed screenshot gap, maintenance guide, rollback procedure, and bilingual README entry links complete. |
| A16 | No regressions in lint, TypeScript, applicable unit/integration, build, Linux/Windows CI and existing browser/Electron tests; mark tests not run with reasons. |

Additional manual verification: test Chromium and at least one other current browser if available (Firefox/Safari/Edge where supported); mobile web editor must not be promoted as supported without evidence. Verify website readability on a restricted/low-memory machine if available. For release assets, verify exact bytes selectively with SHA-256 and Authenticode where Windows tooling is available; never imply native execution from metadata checks. The site launch does not itself certify unsigned binaries.

## 9. Documentation and release/deployment integration

- Update both README entry sections with the proposed official website URL only when clearly labelled pending or after actual verification; retain direct web editor and GitHub Releases links. Correct stale statements that v0.2.0 is only in preparation if still present, while accurately retaining beta/unsigned status and known limitations.
- Add `website/README.md` or `docs/distribution/product-website.md` with architecture, build/preview commands, localisation workflow, screenshot generation, release metadata refresh/validation, route map, privacy, test matrix, SW migration, publishing instructions and troubleshooting.
- Add concise maintainer deployment and rollback steps. Proposed flow: merge reviewed PR; manually run Pages from reviewed `main`; verify deployment job's source SHA, site/editor URLs, locale routes, links and live browser/network/PWA behaviour; then set repository About URL manually and share canonical landing links. If rollback needed, deploy a previously reviewed **compatible** Pages assembly and account for SW version/route behaviour; do not destroy release assets or rewrite git history. Test rollback scenario in local staging where feasible. Reverting to old worker behaviour can reintroduce site interception — document this trade-off.
- Keep `docs/distribution-readiness.md` historical evidence intact or clearly append a dated update. Add website progress to an appropriately scoped tracker (e.g. `docs/website/IMPLEMENTATION_PROGRESS.md` or existing tracker without overwriting release history).
- Provide a short bilingual launch message and listing copy as optional handover materials (not automatically posted), plus a concise checklist for the maintainer. Do not change the application licence, author name, release version, signing policy, release files or personal blog without approval.

## 10. Execution plan and persistence rules

Follow repository `AGENTS.md` exactly. Work in recoverable checkpoints and avoid repeating the previous lost-cloud-session failure mode. Before editing, verify `git remote -v`, branch, status, SHA, nested instructions and existing user changes. Use dedicated non-default branch. Do not reset/clean unrelated changes, force-push, change protected settings or bypass platform restrictions.

| Milestone | Scope | Checkpoint and validation |
|---|---|---|
| M0 | Baseline audit, actual release/deployment verification, design/URL/SW plan | Record source SHA, observed facts vs assumptions, unresolved risks, and a concise implementation plan. |
| M1 | Static website architecture, shared bilingual content/templates, metadata schema/refresh/validation, base-path assembly | Focused tests, generated pages, verified external commit before proceeding. |
| M2 | Visual design, EN/FR copy, features, downloads, support, screenshots, accessibility and SEO | Local production preview, screenshot evidence and responsive checks; commit/push checkpoint. |
| M3 | Service-worker isolation, legacy migration, Pages build integration, CI | Regression tests for app/PWA/website, no deployment; commit/push checkpoint. |
| M4 | Full validation, documentation, rollback plan, final PR | Record commands/results, link checks, budgets, security caveats, branch/ref and review instructions. |

Commit meaningful changes incrementally. Where supported and authorised, push each milestone to the dedicated branch and verify the remote ref using `git ls-remote --heads origin refs/heads/<branch>` or the platform-supported PR mechanism. If unable to verify external persistence, follow AGENTS.md: provide the safest available verified export/handoff, mark LOCAL ONLY / EXTERNAL BACKUP PENDING, and stop before another major milestone. Do not proceed solely on an ephemeral local commit. Record full SHAs and actual PR URL; do not invent them. Limit retries, use bounded commands and diagnose failures before retrying. No new paid services, paid CI, credentials, domains or external publication.

## 11. Expected deliverables and final report

Deliver complete implementation, not just recommendations: source/templates/localised content, release metadata and validation tooling, Pages-only assembly scripts, safe SW change if needed, optimised real assets, tests, CI integration, documentation, and a reviewable PR. Provide local preview commands (adapt to actual scripts) and screenshots of desktop/mobile views in English and French through an approved PR/artefact mechanism. Include before/after build structure and exact proposed public URLs. Never report screenshots, tests or deployments not actually produced.

Final report must contain:

1. Executive outcome: completed, partial or blocked, and the recommended launch decision.
2. Repository/branch/base/final SHA, clean status, verified external checkpoint and PR URL.
3. Feature summary and architectural decisions, especially why the existing root editor URL is preserved, site route isolation and legacy SW migration.
4. Actual release metadata verification status, public editor HTTP/browser verification and distinction between source/release/Pages commits; explain failed release run only from observed evidence.
5. Test table with exact commands, environment, pass/fail/skip, accessibility/performance measurements and remaining native-browser/Windows checks. Map A01–A16 to evidence.
6. Separate readiness classifications (READY / CONDITIONALLY READY / NOT READY) for product site, editor/PWA coexistence, download metadata, unsigned Windows beta, and Pages deployment. Do not classify Windows as signed/stable based on site completion.
7. Known limitations, decisions made without explicit guidance, residual risks, external approvals and maintainer actions. State explicitly no public deployment or release modification was made unless authorised separately.
8. Maintainer checklist: review PR and live preview; resolve blockers; merge; manually deploy; verify fresh and previously installed browser sessions, all download links and checksum docs; set official homepage; promote the web-first launch. Do not promote unsigned desktop binaries as a stable public release.

**Definition of done:** The maintainer can review and deploy a free, professional bilingual product website from the existing repository; visitors can reliably reach the correct editor and official, accurately labelled downloads; the established editor URL/PWA and release packages retain their intended behaviour; the site makes no unverified security, compatibility or feature claims; and the whole change is recoverable, tested, documented and ready for manual deployment approval.
