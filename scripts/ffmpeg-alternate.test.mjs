// Tests for the pinned alternate-FFmpeg provenance check. Synthetic bytes only;
// no network. Run: node --test scripts/ffmpeg-alternate.test.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import JSZip from "jszip";
import { archiveName, checkPin, readPin, refresh, releaseUrl, shasumFor, validatePin, verifyDll } from "./ffmpeg-alternate.mjs";

const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const free = Buffer.from("synthetic non-proprietary ffmpeg");
const proprietary = Buffer.from("synthetic default ffmpeg with proprietary codecs");

async function fixture(version = "9.8.7", dll = free, extra = {}) {
  const zip = new JSZip();
  zip.file("ffmpeg.dll", dll);
  for (const [name, content] of Object.entries(extra)) zip.file(name, content);
  const archive = await zip.generateAsync({ type: "nodebuffer" });
  const name = archiveName(version);
  const shasums = `${"0".repeat(64)} *electron-v${version}-win32-x64.zip\n${sha(archive)} *${name}\n`;
  const fetcher = async (url) => (url.endsWith("SHASUMS256.txt") ? Buffer.from(shasums) : archive);
  return { archive, shasums, fetcher };
}

test("the committed pin is valid and matches the installed Electron", async () => {
  const pin = await readPin();
  const installed = JSON.parse(await readFile(new URL("../node_modules/electron/package.json", import.meta.url), "utf8")).version;
  await checkPin(pin, installed);
  assert.equal(pin.archive, `ffmpeg-v${installed}-win32-x64.zip`);
  assert.match(pin.archiveUrl, /^https:\/\/github\.com\/electron\/electron\/releases\/download\//);
  await assert.rejects(checkPin(pin, "0.0.1"), /refresh/);
});

test("refresh downloads only the official archive and verifies SHASUMS256", async () => {
  const { fetcher } = await fixture();
  const pin = await refresh({ version: "9.8.7", chromiumVersion: "1.2.3.4", defaultDll: proprietary, fetcher, today: "2026-11-30" });
  assert.equal(pin.dllSha256, sha(free));
  assert.equal(pin.replacedDllSha256, sha(proprietary));
  assert.equal(pin.archiveUrl, "https://github.com/electron/electron/releases/download/v9.8.7/ffmpeg-v9.8.7-win32-x64.zip");
  const tampered = async (url) => (url.endsWith("SHASUMS256.txt") ? Buffer.from(`${"1".repeat(64)} *ffmpeg-v9.8.7-win32-x64.zip\n`) : (await fixture()).archive);
  await assert.rejects(refresh({ version: "9.8.7", chromiumVersion: "1.2.3.4", defaultDll: proprietary, fetcher: tampered }), /SHASUMS256/);
  const extra = await fixture("9.8.7", free, { "evil.dll": "x" });
  await assert.rejects(refresh({ version: "9.8.7", chromiumVersion: "1.2.3.4", defaultDll: proprietary, fetcher: extra.fetcher }), /Unexpected archive contents/);
  const same = await fixture("9.8.7", proprietary);
  await assert.rejects(refresh({ version: "9.8.7", chromiumVersion: "1.2.3.4", defaultDll: proprietary, fetcher: same.fetcher }), /must differ/);
});

test("verification accepts only the pinned alternate build", async () => {
  const { fetcher } = await fixture();
  const pin = await refresh({ version: "9.8.7", chromiumVersion: "1.2.3.4", defaultDll: proprietary, fetcher, today: "2026-11-30" });
  assert.equal(verifyDll(free, pin), sha(free));
  assert.throws(() => verifyDll(proprietary, pin), /DEFAULT FFmpeg/);
  assert.throws(() => verifyDll(Buffer.concat([free, Buffer.from("x")]), pin), /not the pinned alternate/);
});

test("pins pointing anywhere but Electron's GitHub release are rejected", async () => {
  const pin = await readPin();
  for (const change of [
    { archiveUrl: pin.archiveUrl.replace("github.com/electron/electron", "example.com/mirror") },
    { shasumsUrl: "https://example.com/SHASUMS256.txt" },
    { archive: "ffmpeg-v1.0.0-win32-x64.zip" },
    { arch: "arm64" },
    { dllSha256: "abc" },
    { replacedDllSha256: pin.dllSha256 },
  ]) {
    assert.throws(() => validatePin({ ...pin, ...change }));
  }
  assert.throws(() => archiveName("../1.0.0"), /Invalid Electron version/);
  assert.throws(() => shasumFor("", "x.zip"), /exactly one/);
});

test("packaging configuration enables the alternate FFmpeg", async () => {
  const config = await readFile(new URL("../electron-builder.yml", import.meta.url), "utf8");
  assert.match(config, /^downloadAlternateFFmpeg: true$/m);
  assert.doesNotMatch(config, /^electronDownload:/m, "no mirror or checksum override");
});

test("downloads are limited to Electron's GitHub release assets", () => {
  assert.equal(releaseUrl("45.5.0", "SHASUMS256.txt"), "https://github.com/electron/electron/releases/download/v45.5.0/SHASUMS256.txt");
  assert.equal(releaseUrl("45.5.0", "ffmpeg-v45.5.0-win32-x64.zip"), "https://github.com/electron/electron/releases/download/v45.5.0/ffmpeg-v45.5.0-win32-x64.zip");
  for (const [version, file] of [["45.5.0", "evil.zip"], ["45.5.0", "ffmpeg-v1.0.0-win32-x64.zip"], ["1.0.0/../../x", "SHASUMS256.txt"],
    ["45.5.0?x=1", "SHASUMS256.txt"], ["45.5.0#a", "SHASUMS256.txt"], ["@evil.example", "SHASUMS256.txt"]]) {
    assert.throws(() => releaseUrl(version, file));
  }
});
