import { createHash } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { distributionNames } from "./release-assets.mjs";

export const REPO = "bakodramane/pdf_manager";
export const PROJECT = "https://github.com/" + REPO;
export const EDITOR = "https://bakodramane.github.io/pdf_manager/";
const snapshot = fileURLToPath(new URL("../website/data/release.json", import.meta.url));
const manifestName = "SHA256SUMS.txt";
const API = "https://api.github.com";
const DOWNLOADS = "https://github.com";
const tagFormat = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/;
const kinds = ["installer", "portable", "web", "shipped", "buildTree", "notices", "checksums"];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

function ensure(condition, reason) {
  if (!condition) throw new Error(reason);
}

// The tag is the only external value that reaches a request URL. Accept only a
// v-prefixed semantic version so it cannot alter the host, path, query or fragment.
export function releaseTag(tag) {
  ensure(typeof tag === "string" && tagFormat.test(tag), "An explicit v-prefixed semantic version tag is required");
  return tag;
}

// Build a request URL on a fixed GitHub origin and confirm it was not altered.
function githubUrl(origin, path) {
  const url = new URL(path, origin);
  ensure(url.origin === origin && url.pathname === path && url.search === "" && url.hash === "",
    "Refusing an unexpected GitHub request URL");
  return url.href;
}

function validDate(value, length) {
  const format = length === 10 ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
  return typeof value === "string" && format.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, length) === value.slice(0, length);
}

function contract(version, signed) {
  const names = distributionNames(version, String(signed));
  return [
    names.find((name) => /-Setup(?:-UNSIGNED)?\.exe$/.test(name)),
    names.find((name) => /-portable(?:-UNSIGNED)?\.exe$/.test(name)),
    names.find((name) => name.endsWith("-web.zip")),
    names.find((name) => name.endsWith("-sbom-shipped.cdx.json")),
    names.find((name) => name.endsWith("-sbom-build-tree.cdx.json")),
    names.find((name) => name.endsWith("-THIRD-PARTY-NOTICES.txt")),
    manifestName,
  ];
}

export function validateRelease(data) {
  ensure(data && data.repository === REPO && data.draft === false, "Expected the official non-draft release");
  ensure(typeof data.version === "string" && releaseTag(data.tag) === "v" + data.version
    && data.url === PROJECT + "/releases/tag/" + data.tag
    && data.prerelease === data.version.includes("-"), "Invalid tag, release URL or channel");
  ensure(validDate(data.publishedAt, 19) && validDate(data.verifiedOn, 10)
    && data.verifiedOn >= data.publishedAt.slice(0, 10), "Invalid publication or verification date");
  ensure(Array.isArray(data.assets) && data.assets.length === kinds.length, "Expected seven official assets");
  const byKind = new Map(data.assets.map((asset) => [asset.kind, asset]));
  const unsigned = contract(data.version, false);
  const names = byKind.get("installer")?.name === unsigned[0] ? unsigned : contract(data.version, true);
  const unique = new Set();
  const assets = kinds.map((kind, i) => {
    const asset = byKind.get(kind);
    const name = names[i];
    const url = PROJECT + "/releases/download/" + data.tag + "/" + name;
    ensure(asset && asset.name === name && asset.url === url, "Missing, duplicate or unexpected asset name or URL");
    const { bytes, sha256, signing } = asset;
    ensure(Number.isSafeInteger(bytes) && bytes > 0 && typeof sha256 === "string"
      && /^[a-f0-9]{64}$/.test(sha256) && !unique.has(sha256), "Invalid asset size or invalid or duplicate SHA-256");
    unique.add(sha256);
    const validated = { kind, name, url, bytes, sha256 };
    if (i < 2) {
      ensure((signing?.status === "unknown" && Object.keys(signing).length === 1)
        || (["unsigned", "signed-verified"].includes(signing?.status)
          && signing.method === "authenticode" && validDate(signing.checkedOn, 10)
          && signing.checkedOn <= data.verifiedOn && Object.keys(signing).length === 3
          && name.endsWith("-UNSIGNED.exe") === (signing.status === "unsigned")),
      "Invalid or inconsistent Authenticode evidence");
      // Rebuild the evidence from validated fields so no unchecked input is persisted.
      validated.signing = signing.status === "unknown" ? { status: "unknown" }
        : { status: signing.status, method: "authenticode", checkedOn: signing.checkedOn };
    } else {
      ensure(!("signing" in asset), "Signing is only applicable to Windows executables");
    }
    return validated;
  });
  return {
    repository: REPO, tag: data.tag, version: data.version, url: PROJECT + "/releases/tag/" + data.tag, draft: false,
    prerelease: data.prerelease, publishedAt: data.publishedAt, verifiedOn: data.verifiedOn, assets,
  };
}

export async function readRelease() {
  return validateRelease(JSON.parse(await readFile(snapshot, "utf8")));
}

function parseManifest(bytes) {
  const entries = new Map();
  for (const line of bytes.toString("utf8").trimEnd().split(/\r?\n/)) {
    const match = /^([a-f0-9]{64}) {2}([0-9A-Za-z.-]+)$/.exec(line);
    ensure(match && !entries.has(match[2]), "Invalid or duplicate checksum entry");
    entries.set(match[2], match[1]);
  }
  return entries;
}

export function fromGitHub(api, tag, channel, manifest, verifiedOn, evidence = {}) {
  ensure(api?.tag_name === tag && api.draft === false && ["beta", "stable"].includes(channel)
    && api.prerelease === (channel === "beta"), "Expected a published release in the requested tag and channel");
  const version = tag.slice(1);
  const unsigned = contract(version, false);
  ensure(Array.isArray(api.assets) && api.assets.length === kinds.length, "Expected seven uploaded assets");
  const byName = new Map(api.assets.map((asset) => [asset.name, asset]));
  const names = byName.has(unsigned[0]) ? unsigned : contract(version, true);
  const entries = parseManifest(manifest);
  ensure(entries.size === kinds.length - 1, "Invalid checksum manifest file count");
  const assets = names.map((name, i) => {
    const asset = byName.get(name);
    ensure(asset?.state === "uploaded", "Missing, duplicate or unexpected asset");
    const kind = kinds[i];
    const sha256 = kind === "checksums" ? hash(manifest) : entries.get(name);
    ensure(sha256 && (asset.digest == null || asset.digest === "sha256:" + sha256),
      "GitHub digest and checksum manifest disagree");
    if (kind === "checksums") ensure(asset.size === manifest.length, "Manifest bytes disagree with metadata");
    const item = { kind, name, url: asset.browser_download_url, bytes: asset.size, sha256 };
    if (i < 2) item.signing = evidence[sha256] ?? { status: "unknown" };
    return item;
  });
  return validateRelease({
    repository: REPO, tag, version, url: api.html_url, draft: api.draft, prerelease: api.prerelease,
    publishedAt: api.published_at, verifiedOn, assets,
  });
}

async function fetchBytes(url, limit, headers) {
  const { origin } = new URL(url);
  ensure(origin === API || origin === DOWNLOADS, "Refusing a request outside GitHub");
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error("GitHub returned HTTP " + response.status);
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > limit) throw new Error("GitHub response exceeds the size limit");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

export async function fetchRelease(tag, channel, evidence, verifiedOn = new Date().toISOString().slice(0, 10)) {
  const safeTag = encodeURIComponent(releaseTag(tag));
  ensure(["beta", "stable"].includes(channel), "Explicitly select beta or stable");
  const token = process.env.GH_TOKEN;
  const headers = { Accept: "application/vnd.github+json", ...(token && { Authorization: "Bearer " + token }) };
  const apiUrl = githubUrl(API, "/repos/" + REPO + "/releases/tags/" + safeTag);
  const manifestUrl = githubUrl(DOWNLOADS, "/" + REPO + "/releases/download/" + safeTag + "/" + manifestName);
  const api = JSON.parse(await fetchBytes(apiUrl, 1024 * 1024, headers));
  const manifest = await fetchBytes(manifestUrl, 16 * 1024);
  return fromGitHub(api, tag, channel, manifest, verifiedOn, evidence);
}

async function cli() {
  const [mode, ...args] = process.argv.slice(2);
  const saved = await readRelease().catch((error) => {
    if (mode !== "refresh" || error.code !== "ENOENT") throw error;
    return null;
  });
  const evidence = Object.fromEntries((saved?.assets ?? []).filter((asset) => asset.signing).map((asset) => [asset.sha256, asset.signing]));
  if (mode === "check" && args.length === 0) {
    const live = await fetchRelease(saved.tag, saved.prerelease ? "beta" : "stable", evidence);
    ensure(JSON.stringify({ ...live, verifiedOn: saved.verifiedOn }) === JSON.stringify(saved),
      "Live release differs from the reviewed snapshot");
    console.log("Official release and checksum manifest match " + saved.tag);
  } else if (mode === "refresh" && (args.length === 4 || args.length === 6)
    && args[0] === "--tag" && args[2] === "--channel" && (args.length === 4 || args[4] === "--evidence")) {
    const extra = args[5] ? JSON.parse(await readFile(args[5], "utf8")) : {};
    const fresh = await fetchRelease(args[1], args[3], { ...evidence, ...extra });
    // Persist only the allowlisted, revalidated snapshot, never raw network data.
    const reviewed = JSON.stringify(validateRelease(fresh), null, 2) + "\n";
    const temporary = snapshot + "." + process.pid + ".tmp";
    await writeFile(temporary, reviewed, { flag: "wx" });
    try {
      await rename(temporary, snapshot);
    } finally {
      await rm(temporary, { force: true });
    }
    console.log("Refreshed " + fresh.tag + ". Review the snapshot before deployment.");
  } else {
    throw new Error("Usage: site-release.mjs check | refresh --tag vVERSION --channel beta|stable [--evidence path.json]");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    await cli();
  } catch (error) {
    console.error("Release metadata: " + error.message + ". The existing snapshot was retained.");
    process.exitCode = 1;
  }
}
