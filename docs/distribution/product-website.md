# PDF Manager product website

The Pages project keeps the editor and its existing PWA identity at the project root. The proposed product pages are the [English website](https://bakodramane.github.io/pdf_manager/site/) and [French website](https://bakodramane.github.io/pdf_manager/site/fr/). The site links to the [editor](https://bakodramane.github.io/pdf_manager/). Share the product URLs after verifying an approved deployment.

## Build and review

Use the Node version in `.nvmrc`. Install Poppler for the PDF regression tests and Playwright Chromium for browser checks.

```sh
npm ci
npm run test:site
npm run build:pages
npm run test:pages
npx playwright install chromium
npm run test:e2e:site
node scripts/serve-pages.mjs 4183 /pdf_manager/
```

Preview [English](http://127.0.0.1:4183/pdf_manager/site/) and [French](http://127.0.0.1:4183/pdf_manager/site/fr/). To test a different base use `node scripts/serve-pages.mjs 4184 /preview/other/`. The preview binds to loopback.

| Path | Purpose |
| --- | --- |
| `dist/` | Editor build from `npm run build`. Electron and the release web ZIP use this tree. |
| `website-dist/` | Static English and French indexes, local assets and sitemap from `npm run build:site`. |
| `pages-dist/` | A byte-for-byte copy of the editor build with the product files under `site/`. Only the manual Pages workflow uploads this tree. |

The assembly verifies input types, refuses editor/site collisions and uses dedicated staging directories. After an interrupted build, verify that no build process is using `website-dist-staging/` or `pages-dist-staging/` before moving that generated directory aside. If staging contains `previous/` and the output is missing, recover that previous output first.

Update copy in `scripts/site-copy.mjs` and markup in `scripts/site-template.mjs`. Verify English and French UI terms against `src/i18n/`. Directory indexes, relative asset links and stable anchors work with alternate base paths. Canonical, social sharing and sitemap URLs use the project hostname. Robots rules are scoped to the origin root. Leave the account site's rules alone and keep the editor's `noindex, nofollow`.

The product pages use static HTML, local CSS and images, and native details controls. The site meta CSP blocks scripts and connections. Framing protection requires a response header. The editor retains its own CSP. The site has no analytics or external background requests. GitHub Pages may log ordinary requests.

### Screenshot capture

Build the intended editor commit and run `node scripts/serve-dist.mjs 4173 /pdf_manager/`. Run `node scripts/capture-site-editor.mjs <temporary-directory>`. Append `msedge` on Windows to use installed Microsoft Edge. The script loads only synthetic PDFs in separate English and French contexts. Convert the output PNGs to WebP at 1200 × 810. The current images used Pillow 12.2.0 with `quality=84` and `method=6`. Update the version and edition caption if the capture changes. The site icon is an 80 px derivative of `public/icon.png`.

The Product website checks workflow uploads English and French desktop and mobile screenshots. To reproduce them, set `SITE_SCREENSHOTS` to an absolute output directory and run `npm run test:e2e:site`. Set `SITE_BROWSER=firefox` to use Playwright Firefox.

### Download data

`website/data/release.json` holds the reviewed tag, publication timestamp and verification date. The browser uses no release API. To advance the snapshot, explicitly select a published tag and channel.

```sh
node scripts/site-release.mjs refresh --tag v0.2.0-beta.1 --channel beta
npm run site:release:check
```

Replace the tag and use `stable` for a stable release. Refresh validates the repository, tag, channel, exact asset contract, uploaded status and checksum manifest. It retains the previous file if verification fails. The read-only check compares the reviewed snapshot to the live metadata and manifest. The Pages workflow requires this check to pass. If Node needs the operating system's certificate store, use `node --use-system-ca scripts/site-release.mjs check`. An optional `GH_TOKEN` with read access is sent only to the GitHub API.

Download the executables, compare the hashes and check Authenticode on Windows. Refresh carries forward signing evidence only for the same SHA-256. To record new evidence, pass `--evidence path.json` with the exact SHA-256 as the key and an object containing `status` (`unsigned` for observed `NotSigned` or `signed-verified` for a valid signature from the intended publisher), `method` (`authenticode`) and `checkedOn` (UTC date in `YYYY-MM-DD`). Without evidence the site shows the signature as unverified. Review snapshot, links and copy in a PR. The published download version, repository commit and deployed editor commit are independent.

### Service worker transition

The previous editor worker can answer a product-site navigation with editor HTML. The new worker leaves the exact `site` path segment and its subtree to the browser. The editor keeps its existing root, manifest and offline controls. The product pages use normal network and HTTP cache behaviour.

An older installation may still answer a direct product-site visit until the update activates. Open the editor while connected, export work in all editor tabs and choose **Reload now** when the update is offered. Reopen the product site after the editor reloads. The GitHub READMEs remain an external fallback.

Une ancienne installation peut encore répondre à l’adresse du site. Ouvrez l’éditeur en ligne et exportez votre travail dans les onglets ouverts. Lorsque la mise à jour est proposée, choisissez **Recharger maintenant**, puis revenez sur le site. Les fichiers README de GitHub restent accessibles.

The browser regression restores the old unconditional fallback with a separate cache version. It loads and exports a synthetic PDF while a new worker waits, explicitly activates the update, then opens both product pages. It checks that offline reset preserves an unrelated cache and registration, that neither site files nor PDFs enter the editor cache, and that the editor reloads offline with both OCR packs prepared.

## Deploy and roll back

1. Review the PR, CI checks and screenshot artefacts. Review the hosted download files and their signing status.
2. Merge the reviewed change and manually run **Deploy web edition (GitHub Pages)** from `main`. The existing Pages environment remains the deployment gate. The workflow verifies the live release metadata before uploading the assembly.
3. Check the deployed source SHA. In a clean profile, open both product URLs and the existing editor, inspect network requests and follow language switches and editor links. In a previously installed profile, verify save/update/reload, editor import and export, offline mode and both site languages.
4. Check the versioned downloads and verification links. Set the repository About homepage to the verified English URL and share the web editor first.
5. To roll back site content, review a revert on `main` and manually redeploy a known-compatible assembly retaining the worker's route bypass. Retain the bypass if withdrawing the site so the route returns a real HTTP response. The older worker would serve the editor fallback again. Browser updates still activate through the normal user-controlled flow.

## Suggested launch copy

**English.** PDF Manager now has an English and French product website. Open the free editor to organise, annotate, compress or convert PDFs on your device, with offline recognition for printed English and French text. The website explains how to prepare offline use and verify the unsigned Windows beta.

**Français.** PDF Manager dispose désormais d’un site en français et en anglais. L’éditeur libre et gratuit permet d’organiser, d’annoter, de compresser et de convertir vos PDF sur votre appareil. Le site explique comment préparer la reconnaissance de texte hors ligne et vérifier les fichiers de la bêta Windows non signée.

**Short listing.** Free, open-source PDF tools with local document processing and offline English/French OCR. Start in the web editor.

**Annonce courte.** Outils PDF libres et gratuits, avec traitement local et reconnaissance de texte hors ligne en français et en anglais. Ouvrez l’éditeur web pour commencer.
