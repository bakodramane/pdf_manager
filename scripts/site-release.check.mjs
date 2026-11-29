import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { fetchRelease, fromGitHub, readRelease, releaseTag, validateRelease } from "./site-release.mjs";
import { readSigning, validateSigning } from "./site-signing.mjs";
import { escapeHtml, render } from "./site-template.mjs";

const release = await readRelease();
const signing = await readSigning(release);
const tag = "v0.2.0-beta.2";
const date = release.verifiedOn;
const sum = (bytes) => createHash("sha256").update(bytes).digest("hex");

function fixture(version = tag.slice(1)) {
  const fixtureTag = "v" + version;
  const retag = (value) => value.replaceAll(release.version, version);
  const lines = release.assets.filter(({ kind }) => kind !== "checksums")
    .map(({ name, sha256 }) => sha256 + "  " + retag(name)).sort();
  const manifest = Buffer.from(lines.join("\n") + "\n");
  const api = {
    tag_name: fixtureTag, draft: false, prerelease: version.includes("-"),
    html_url: retag(release.url), published_at: release.publishedAt,
    assets: release.assets.map(({ name, url, bytes, sha256, kind }) => ({
      name: retag(name), browser_download_url: retag(url), state: "uploaded",
      size: kind === "checksums" ? manifest.length : bytes,
      digest: "sha256:" + (kind === "checksums" ? sum(manifest) : sha256),
    })),
  };
  return { api, manifest, fixtureTag };
}

test("explicit stable and beta selection, unknown signing by default", () => {
  for (const [version, channel] of [[tag.slice(1), "beta"], ["0.2.0", "stable"]]) {
    const { api, manifest, fixtureTag } = fixture(version);
    const snapshot = fromGitHub(api, fixtureTag, channel, manifest, date);
    assert.equal(snapshot.assets[0].signing.status, "unknown");
    assert.throws(() => fromGitHub(api, fixtureTag, channel === "beta" ? "stable" : "beta", manifest, date));
  }
});

test("rejects unsafe or inconsistent API fields and manifest entries", () => {
  for (const mutate of [
    (api) => { api.draft = true; },
    (api) => { api.html_url = api.html_url.replace("bakodramane", "wrong-owner"); },
    (api) => { api.assets[0].browser_download_url += "/../malformed"; },
    (api) => { api.assets[0].name = "<img src=x onerror=alert(1)>"; },
    (api) => { api.assets[0] = api.assets[1]; },
    (api) => { api.assets.pop(); },
    (api) => { api.assets[0].digest = "sha256:oops"; },
  ]) {
    const { api, manifest } = fixture();
    mutate(api);
    assert.throws(() => fromGitHub(api, tag, "beta", manifest, date));
  }
  const { api, manifest } = fixture();
  const changed = Buffer.from((manifest[0] === 48 ? "1" : "0") + manifest.toString("utf8").slice(1));
  assert.throws(() => fromGitHub(api, tag, "beta", changed, date), /disagree/);
  assert.throws(() => fromGitHub(api, tag, "beta", Buffer.concat([manifest, manifest]), date), /duplicate/);
});

test("a signature assertion needs matching naming and evidence", () => {
  const invalid = structuredClone(release);
  invalid.assets[0].signing = { status: "signed-verified", method: "invalid", checkedOn: date };
  assert.throws(() => validateRelease(invalid), /Authenticode/);
  invalid.assets[0].signing.status = "unknown";
  assert.throws(() => validateRelease(invalid), /Authenticode/);
  assert.equal(escapeHtml('<a href="x">&'), "&lt;a href=&quot;x&quot;&gt;&amp;");
});

test("network failure leaves the dated snapshot usable offline", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("fixture network outage"); });
  await assert.rejects(() => fetchRelease(tag, "beta"), /fixture network outage/);
  assert.deepEqual(await readRelease(), release);
  assert.ok(render("en", release, signing).includes(release.tag));
  assert.match(render("fr", release, signing), /<html lang="fr">/);
});

test("published API fields are allowlisted and never become public HTML", () => {
  const { api, manifest } = fixture();
  api.body = "<script>untrustedHtml()</script>";
  api.assets[0].label = api.body;
  const release = fromGitHub(api, tag, "beta", manifest, date);
  assert.doesNotMatch(render("en", release, signing), /untrustedHtml/);
});

test("only a semantic version tag reaches a fixed GitHub request URL", async (t) => {
  const requested = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    requested.push(String(url));
    throw new Error("fixture network outage");
  });
  for (const unsafe of ["v1.0.0/../../evil", "v1.0.0?x=1", "v1.0.0#x", "v1.0.0%2F", "1.0.0", "v01.0.0", "v1.0", "", null]) {
    assert.throws(() => releaseTag(unsafe), /semantic version tag/);
    await assert.rejects(() => fetchRelease(unsafe, "beta"), /semantic version tag/);
    const tampered = structuredClone(release);
    tampered.tag = unsafe;
    assert.throws(() => validateRelease(tampered));
  }
  assert.deepEqual(requested, []);
  await assert.rejects(() => fetchRelease(tag, "beta"), /fixture network outage/);
  assert.deepEqual(requested, ["https://api.github.com/repos/bakodramane/pdf_manager/releases/tags/" + tag]);
});

test("the persisted snapshot is rebuilt from validated fields only", () => {
  const validated = validateRelease(structuredClone(release));
  assert.deepEqual(validated, release);
  const { api, manifest } = fixture();
  const evidence = { [release.assets[0].sha256]: { status: "unsigned", method: "authenticode", checkedOn: date } };
  const snapshot = fromGitHub(api, tag, "beta", manifest, date, evidence);
  assert.notEqual(snapshot.assets[0].signing, evidence[release.assets[0].sha256]);
  assert.deepEqual(snapshot.assets[0].signing, evidence[release.assets[0].sha256]);
  assert.deepEqual(Object.keys(snapshot), Object.keys(release));
});

test("code-signing status cannot claim signing or sponsorship prematurely", () => {
  const base = { programme: "SignPath Foundation", status: "preparing", updatedOn: "2026-11-29" };
  assert.equal(validateSigning(base, release).acknowledge, false);
  for (const status of ["preparing", "applied", "accepted"]) {
    for (const lang of ["en", "fr"]) {
      const page = render(lang, release, validateSigning({ ...base, status }, release));
      assert.doesNotMatch(page, /Free code signing provided by SignPath\.io/);
      assert.match(page, /docs\/signing\/CODE_SIGNING_POLICY\.md/);
      assert.match(page, lang === "fr" ? /VERIFY_WINDOWS_SIGNATURE\.fr\.md/ : /VERIFY_WINDOWS_SIGNATURE\.md/);
    }
  }
  // The current promoted release is unsigned, so "active" must be refused.
  assert.throws(() => validateSigning({ ...base, status: "active" }, release), /signed-verified/);
  const signedRelease = structuredClone(release);
  for (const asset of signedRelease.assets.filter((item) => item.signing)) {
    asset.signing = { status: "signed-verified", method: "authenticode", checkedOn: release.verifiedOn };
  }
  const active = validateSigning({ ...base, status: "active" }, signedRelease);
  assert.equal(active.acknowledge, true);
  for (const lang of ["en", "fr"]) {
    assert.match(render(lang, signedRelease, active), /Free code signing provided by SignPath\.io, certificate by SignPath Foundation\./);
  }
  for (const invalid of [{ ...base, status: "approved" }, { ...base, programme: "Other" }, { ...base, updatedOn: "2026-02-30" },
    { ...base, extra: true }, null, []]) {
    assert.throws(() => validateSigning(invalid, release));
  }
  assert.throws(() => render("en", release), /code-signing status is required/);
});
