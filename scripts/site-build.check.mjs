import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

const dist = new URL("../dist/", import.meta.url);
const pages = new URL("../pages-dist/", import.meta.url);
const read = (path, root = pages) => readFile(new URL(path, root));

test("Pages has an identical editor build and a site excluded from editor inputs", async () => {
  const app = (await readdir(dist, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile()).map((entry) =>
      relative(fileURLToPath(dist), join(entry.parentPath, entry.name)).split(sep).join("/"));
  assert.ok(app.includes("index.html"));
  assert.ok(app.includes("sw.js"));
  assert.ok(app.every((path) => !path.startsWith("site/")));
  for (const path of app) {
    assert.deepEqual(await read(path), await read(path, dist), path);
  }
  const worker = (await read("sw.js")).toString();
  assert.doesNotMatch(worker.match(/^const PRECACHE = .+;$/m)?.[0] ?? "", /site\/|website/);
  const page = (await read("index.html")).toString();
  assert.match(page, /noindex, nofollow/);
  assert.match(page, /script-src &#39;self&#39;|script-src 'self'/);
  const manifest = JSON.parse(await read("manifest.webmanifest"));
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.doesNotMatch((await read("THIRD-PARTY-NOTICES.txt")).toString(), /axe-core/);
  const sbom = JSON.parse(await readFile(new URL("../build-meta/sbom-shipped.cdx.json", import.meta.url)));
  assert.ok(sbom.components.length > 0);
  assert.ok(sbom.components.every((component) => component.name !== "axe-core"));
});

test("HTML, CSS and loaded media stay within compressed transfer budgets", async (t) => {
  const css = await read("site/assets/site.css");
  const icon = await read("site/assets/app-icon.png");
  for (const [language, path] of [["en", "site/index.html"], ["fr", "site/fr/index.html"]]) {
    const document = await read(path);
    assert.doesNotMatch(document.toString(), /<script\b|<link[^>]*rel="manifest"/i);
    const screenshot = await read("site/assets/editor-" + language + ".webp");
    const textRaw = document.length + css.length;
    const textGzip = gzipSync(document).length + gzipSync(css).length;
    const media = screenshot.length + icon.length;
    t.diagnostic(language + " HTML/CSS raw " + textRaw + " B, gzip " + textGzip + " B, media " + media
      + " B, total raw " + (textRaw + media) + " B, estimated compressed " + (textGzip + media) + " B");
    assert.ok(textGzip <= 100 * 1024);
    assert.ok(textGzip + media <= 350 * 1024);
    assert.ok(media <= 1024 * 1024);
  }
});
