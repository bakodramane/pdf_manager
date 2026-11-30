// Regression tests for the Windows code-signing pipeline helpers.
// Run: node --test scripts/signing/signing.test.mjs
// All fixtures are synthetic; no certificate, credential or network is used.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { APP_REQUEST_FILES, distributionRequestFiles, finalizeDistribution, stageApp, stageDistribution } from "./artifacts.mjs";
import { compareDirectories, compareSignedToUnsigned, inspectPe } from "./pe-signature.mjs";
import { resolveSigningConfig } from "./signing-config.mjs";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../../", import.meta.url));

/** Smallest structurally valid PE32+ image with an optional overlay. */
function syntheticPe(bodyLength = 301, fill = 0x41) {
  const peOffset = 0x40;
  const optionalSize = 240;
  const header = Buffer.alloc(peOffset + 24 + optionalSize);
  header.writeUInt16LE(0x5a4d, 0);
  header.writeUInt32LE(peOffset, 0x3c);
  header.writeUInt32LE(0x00004550, peOffset);
  header.writeUInt16LE(0x8664, peOffset + 4);
  header.writeUInt16LE(optionalSize, peOffset + 20);
  const optional = peOffset + 24;
  header.writeUInt16LE(0x20b, optional);
  header.writeUInt32LE(16, optional + 108);
  return Buffer.concat([header, Buffer.alloc(bodyLength, fill)]);
}

/** Simulate Authenticode signing: checksum, security directory, padded certificate table. */
function simulateSign(unsigned, { padByte = 0, certType = 0x0002 } = {}) {
  const info = inspectPe(unsigned);
  const padding = (8 - (unsigned.length % 8)) % 8;
  const der = Buffer.from("3082fake-pkcs7-signed-data");
  const certLength = 8 + der.length;
  const certTable = Buffer.alloc(Math.ceil(certLength / 8) * 8);
  certTable.writeUInt32LE(certLength, 0);
  certTable.writeUInt16LE(0x0200, 4);
  certTable.writeUInt16LE(certType, 6);
  der.copy(certTable, 8);
  const signed = Buffer.concat([unsigned, Buffer.alloc(padding, padByte), certTable]);
  signed.writeUInt32LE(0x12345678, info.checksumOffset);
  signed.writeUInt32LE(unsigned.length + padding, info.certDirectoryOffset);
  signed.writeUInt32LE(certTable.length, info.certDirectoryOffset + 4);
  return signed;
}

test("PE inspection accepts PE32+ and rejects non-PE input", () => {
  const pe = syntheticPe();
  assert.equal(inspectPe(pe).format, "PE32+");
  assert.equal(inspectPe(pe).signed, false);
  assert.equal(inspectPe(simulateSign(pe)).signed, true);
  assert.throws(() => inspectPe(Buffer.from("not a pe file at all, just text padding".repeat(3))), /MZ/);
  const broken = Buffer.from(pe);
  broken.writeUInt32LE(0, 0x40);
  assert.throws(() => inspectPe(broken), /PE signature/);
});

test("a correctly signed file equals the submitted file plus a signature", () => {
  for (const length of [296, 297, 301, 303]) {
    const unsigned = syntheticPe(length);
    const result = compareSignedToUnsigned(unsigned, simulateSign(unsigned));
    assert.equal(result.format, "PE32+");
    assert.ok(result.padding >= 0 && result.padding <= 7);
  }
});

test("modified signed executable fails integrity verification", () => {
  const unsigned = syntheticPe();
  const signed = simulateSign(unsigned);
  const tampered = Buffer.from(signed);
  tampered[400] ^= 0xff;
  assert.throws(() => compareSignedToUnsigned(unsigned, tampered), /content differs/);
  const appended = simulateSign(Buffer.concat([unsigned, Buffer.from("payload")]));
  assert.throws(() => compareSignedToUnsigned(unsigned, appended), /length differs|content differs/);
});

test("unsigned returns, pre-signed inputs, odd padding and non-Authenticode tables are rejected", () => {
  const unsigned = syntheticPe(301);
  assert.throws(() => compareSignedToUnsigned(unsigned, unsigned), /no Authenticode signature/);
  const signed = simulateSign(unsigned);
  assert.throws(() => compareSignedToUnsigned(signed, simulateSign(unsigned)), /already carries/);
  assert.throws(() => compareSignedToUnsigned(unsigned, simulateSign(unsigned, { padByte: 1 })), /padding/);
  assert.throws(() => inspectPe(simulateSign(unsigned, { certType: 0x0001 })), /PKCS#7/);
  const trailing = Buffer.concat([signed, Buffer.alloc(8)]);
  assert.throws(() => inspectPe(trailing), /end of the file/);
});

test("directory comparison requires identical, expected file sets", async () => {
  const work = await mkdtemp(join(tmpdir(), "pdfm-sign-"));
  try {
    const [input, output] = [join(work, "in"), join(work, "out")];
    await mkdir(input);
    await mkdir(output);
    const app = syntheticPe(320, 0x42);
    const uninstaller = syntheticPe(333, 0x43);
    await writeFile(join(input, "PDF Manager.exe"), app);
    await writeFile(join(input, "Uninstall PDF Manager.exe"), uninstaller);
    await writeFile(join(output, "PDF Manager.exe"), simulateSign(app));
    await writeFile(join(output, "Uninstall PDF Manager.exe"), simulateSign(uninstaller));
    const results = await compareDirectories(input, output, ["PDF Manager.exe", "Uninstall PDF Manager.exe"]);
    assert.equal(results.length, 2);
    await assert.rejects(compareDirectories(input, output, ["PDF Manager.exe"]), /Unexpected file set/);
    await writeFile(join(output, "extra.exe"), simulateSign(app));
    await assert.rejects(compareDirectories(input, output), /File sets differ/);
    await rm(join(output, "extra.exe"));
    await rm(join(output, "PDF Manager.exe"));
    await assert.rejects(compareDirectories(input, output), /File sets differ/); // missing artifact
  } finally {
    await rm(work, { recursive: true, force: true });
  }
});

const productionEnv = {
  SIGNING_MODE: "production",
  VERSION: "0.2.0-beta.2",
  REPOSITORY: "bakodramane/pdf_manager",
  IS_FORK: "false",
  EVENT_NAME: "workflow_dispatch",
  REF: "refs/heads/main",
  SIGNPATH_ENABLED: "true",
  SIGNPATH_ORGANIZATION_ID: "00000000-0000-4000-8000-000000000000", // synthetic placeholder
  SIGNPATH_PROJECT_SLUG: "example-project",
  SIGNPATH_TEST_POLICY_SLUG: "test-signing",
  SIGNPATH_RELEASE_POLICY_SLUG: "release-signing",
  SIGNPATH_APP_ARTIFACT_CONFIGURATION_SLUG: "app-binaries",
  SIGNPATH_DISTRIBUTION_ARTIFACT_CONFIGURATION_SLUG: "distribution-executables",
  PDFM_EXPECTED_PUBLISHER: "CN=Example Synthetic Publisher",
};

test("signing disabled: unsigned mode needs no SignPath configuration", () => {
  const config = resolveSigningConfig({ SIGNING_MODE: "unsigned", VERSION: "0.2.0-beta.1" });
  assert.deepEqual(config, { mode: "unsigned", enabled: false, version: "0.2.0-beta.1" });
  assert.throws(() => resolveSigningConfig({ SIGNING_MODE: "signed", VERSION: "0.2.0" }), /Unknown signing mode/);
});

test("successful production preflight selects the release policy", () => {
  const config = resolveSigningConfig(productionEnv);
  assert.equal(config.enabled, true);
  assert.equal(config.policySlug, "release-signing");
  assert.equal(config.appArtifactConfigurationSlug, "app-binaries");
});

test("missing credentials or configuration with signing requested fails clearly", () => {
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNPATH_ENABLED: "" }), /SIGNPATH_ENABLED/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNPATH_ORGANIZATION_ID: "" }), /Missing repository variable SIGNPATH_ORGANIZATION_ID/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNPATH_RELEASE_POLICY_SLUG: undefined }), /SIGNPATH_RELEASE_POLICY_SLUG/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, PDFM_EXPECTED_PUBLISHER: "" }), /PDFM_EXPECTED_PUBLISHER/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNPATH_PROJECT_SLUG: "bad slug!" }), /invalid format/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNPATH_TEST_POLICY_SLUG: "RELEASE-signing" }), /must differ/);
});

test("forks, pull requests and invalid release references never sign", () => {
  assert.throws(() => resolveSigningConfig({ ...productionEnv, IS_FORK: "true" }), /fork/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, REPOSITORY: "someone/pdf_manager" }), /only allowed in/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, EVENT_NAME: "pull_request" }), /workflow_dispatch/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, EVENT_NAME: "push" }), /workflow_dispatch/);
  for (const ref of ["refs/heads/feature", "refs/tags/v0.2.0", "refs/pull/1/merge", ""]) {
    assert.throws(() => resolveSigningConfig({ ...productionEnv, REF: ref }), /only allowed from refs\/heads\/main/);
  }
  assert.throws(() => resolveSigningConfig({ ...productionEnv, VERSION: "v1" }), /Invalid package version/);
});

test("test signing is limited to repository branches and the test policy", () => {
  const config = resolveSigningConfig({ ...productionEnv, SIGNING_MODE: "test", REF: "refs/heads/feat/signpath-code-signing", PDFM_EXPECTED_PUBLISHER: "" });
  assert.equal(config.policySlug, "test-signing");
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNING_MODE: "test", REF: "refs/pull/3/merge" }), /branch of this repository/);
  assert.throws(() => resolveSigningConfig({ ...productionEnv, SIGNING_MODE: "test", SIGNPATH_TEST_POLICY_SLUG: "" }), /SIGNPATH_TEST_POLICY_SLUG/);
});

test("the signing hook refuses unsigned output when signing is required", async () => {
  const sign = require(join(root, "build", "sign.cjs"));
  const saved = { ...process.env };
  try {
    delete process.env.PDFM_SIGN_MODE;
    process.env.PDFM_REQUIRE_SIGNING = "1";
    await assert.rejects(sign({ path: "PDF Manager.exe", hash: "sha256" }), /refusing to produce/);
    process.env.PDFM_REQUIRE_SIGNING = "0";
    await sign({ path: "PDF Manager.exe", hash: "sha256" });
    process.env.PDFM_SIGN_MODE = "something-else";
    await assert.rejects(sign({ path: "PDF Manager.exe", hash: "sha256" }), /Unknown PDFM_SIGN_MODE/);
  } finally {
    process.env = saved;
  }
});

test("signpath-capture collects only the generated uninstaller", async () => {
  const sign = require(join(root, "build", "sign.cjs"));
  const work = await mkdtemp(join(tmpdir(), "pdfm-capture-"));
  const saved = { ...process.env };
  try {
    const uninstaller = join(work, "PDF Manager-1.0.0-Setup.__uninstaller.exe");
    await writeFile(uninstaller, syntheticPe(310));
    Object.assign(process.env, { PDFM_SIGN_MODE: "signpath-capture", PDFM_SIGNPATH_CAPTURE_DIR: join(work, "capture") });
    await sign({ path: uninstaller, hash: "sha256" });
    await sign({ path: join(work, "PDF Manager-1.0.0-Setup.exe"), hash: "sha256" }); // outer file: later request
    await sign({ path: join(work, "resources", "elevate.exe"), hash: "sha256" }); // upstream helper: never signed
    assert.deepEqual(await readFile(join(work, "capture", "Uninstall PDF Manager.exe")), await readFile(uninstaller));
    await assert.rejects(sign({ path: join(work, "unexpected.exe"), hash: "sha256" }), /Unexpected file/);
    await assert.rejects(sign({ path: uninstaller, hash: "sha256" }), /already captured/);
  } finally {
    process.env = saved;
    await rm(work, { recursive: true, force: true });
  }
});

test("signpath-substitute embeds only a verified signed uninstaller", async () => {
  const sign = require(join(root, "build", "sign.cjs"));
  const work = await mkdtemp(join(tmpdir(), "pdfm-substitute-"));
  const saved = { ...process.env };
  try {
    const generated = join(work, "PDF Manager-1.0.0-Setup.__uninstaller.exe");
    const unsigned = syntheticPe(310);
    await writeFile(generated, unsigned);
    await mkdir(join(work, "signed"));
    const signedPath = join(work, "signed", "Uninstall PDF Manager.exe");
    Object.assign(process.env, { PDFM_SIGN_MODE: "signpath-substitute", PDFM_SIGNPATH_SIGNED_DIR: join(work, "signed") });
    await writeFile(signedPath, simulateSign(syntheticPe(310, 0x58))); // signed, but different code
    await assert.rejects(sign({ path: generated, hash: "sha256" }), /content differs/);
    await writeFile(signedPath, simulateSign(unsigned));
    await sign({ path: generated, hash: "sha256" });
    assert.deepEqual(await readFile(generated), await readFile(signedPath));
    await sign({ path: join(work, "PDF Manager-1.0.0-portable.exe"), hash: "sha256" }); // left for the outer request
  } finally {
    process.env = saved;
    await rm(work, { recursive: true, force: true });
  }
});

test("pe-signature CLI exits non-zero on mismatch", async () => {
  const work = await mkdtemp(join(tmpdir(), "pdfm-cli-"));
  try {
    const unsigned = syntheticPe();
    await writeFile(join(work, "a.exe"), unsigned);
    await writeFile(join(work, "b.exe"), simulateSign(unsigned));
    await writeFile(join(work, "c.exe"), simulateSign(syntheticPe(301, 0x5a)));
    const cli = join(root, "scripts", "signing", "pe-signature.mjs");
    execFileSync(process.execPath, [cli, "compare", join(work, "a.exe"), join(work, "b.exe")]);
    assert.throws(() => execFileSync(process.execPath, [cli, "compare", join(work, "a.exe"), join(work, "c.exe")], { stdio: "pipe" }));
  } finally {
    await rm(work, { recursive: true, force: true });
  }
});

test("artifact-configuration templates match the staged file contracts", async () => {
  const config = (name) => readFile(join(root, ".signpath", "artifact-configurations", name), "utf8");
  for (const [name, files] of [
    ["app-binaries.xml", APP_REQUEST_FILES],
    ["distribution-executables.xml", distributionRequestFiles("9.9.9").map((file) => file.replace("9.9.9", "${version}"))],
  ]) {
    const xml = await config(name);
    assert.match(xml, /^<\?xml version="1.0" encoding="utf-8"\?>/);
    assert.match(xml, /<artifact-configuration xmlns="http:\/\/signpath\.io\/artifact-configuration\/v1">/);
    assert.match(xml, /<zip-file>/, "upload-artifact produces a ZIP, so the root must be <zip-file>");
    const paths = [...xml.matchAll(/<pe-file path="([^"]+)"([^>]*)>/g)];
    assert.deepEqual(paths.map((match) => match[1]).sort(), [...files].sort());
    for (const [, , attributes] of paths) {
      assert.match(attributes, /product-name="PDF Manager"/); // metadata restriction (required for OSS)
      assert.match(attributes, /company-name="D\.Bako"/);
    }
    assert.equal((xml.match(/<authenticode-sign /g) ?? []).length, files.length);
    assert.doesNotMatch(xml, /\.dll|max-matches="unbounded"|\*\*/, "never sign upstream DLLs or wildcards");
    for (const parameter of ["version", "source-commit", "workflow-run"]) {
      assert.match(xml, new RegExp(`<parameter name="${parameter}" required="true" />`));
    }
  }
});

test("staging copies exact files and rejects missing or unexpected ones", async () => {
  const work = await mkdtemp(join(tmpdir(), "pdfm-stage-"));
  try {
    const unpacked = join(work, "win-unpacked");
    const capture = join(work, "capture");
    await mkdir(unpacked);
    await mkdir(capture);
    await writeFile(join(unpacked, "PDF Manager.exe"), syntheticPe());
    await writeFile(join(unpacked, "ffmpeg.dll"), syntheticPe());
    await writeFile(join(capture, "Uninstall PDF Manager.exe"), syntheticPe(330));
    await stageApp(unpacked, capture, join(work, "app"));
    await assert.rejects(stageApp(unpacked, capture, join(work, "app")), /EEXIST/); // stale output refused
    await writeFile(join(capture, "extra.exe"), syntheticPe());
    await assert.rejects(stageApp(unpacked, capture, join(work, "app2")), /Unexpected contents/);

    const release = join(work, "release");
    await mkdir(release);
    const [setup, portable] = distributionRequestFiles("1.2.3");
    await writeFile(join(release, setup), syntheticPe(400));
    await assert.rejects(stageDistribution(release, "1.2.3", join(work, "dist")), /non-empty regular file/);
    await writeFile(join(release, portable), syntheticPe(401));
    await writeFile(join(release, "PDF Manager-1.2.3-Setup.exe.blockmap"), "x");
    await stageDistribution(release, "1.2.3", join(work, "dist2"));
    assert.deepEqual((await readdir(join(work, "dist2"))).sort(), [portable, setup].sort());
    await assert.rejects(stageDistribution(release, "v1.2.3", join(work, "dist3")), /Invalid release version/);
    await finalizeDistribution(join(work, "dist2"), "1.2.3", join(work, "final"));
    await assert.rejects(finalizeDistribution(join(work, "dist2"), "1.2.4", join(work, "final2")), /Unexpected contents/);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
});

test("signing workflow keeps secrets, triggers and gates locked down", async () => {
  const workflow = (await readFile(join(root, ".github", "workflows", "windows-code-signing.yml"), "utf8")).replaceAll("\r\n", "\n");
  const on = workflow.slice(workflow.indexOf("\non:"), workflow.indexOf("\npermissions:"));
  assert.doesNotMatch(on, /pull_request|push:|schedule|workflow_run|repository_dispatch/, "never triggered by untrusted events");
  assert.match(on, /options: \[test\]/, "manual dispatch is test-only");
  assert.match(workflow, /\npermissions:\n {2}contents: read\n/);
  assert.doesNotMatch(workflow, /continue-on-error|secrets: inherit|pull_request_target/);
  for (const match of workflow.matchAll(/uses: ([^\s]+)/g)) assert.match(match[1], /@[a-f0-9]{40}$/, `${match[1]} must be pinned to a full SHA`);
  assert.match(workflow, /signpath\/github-action-submit-signing-request@a2c5b60d9c75f073142b653c354b632eedce097b # v3\.2/);
  const jobs = [...workflow.matchAll(/\n {2}([a-z-]+):\n {4}name: /g)].map((match) => match[1]);
  assert.deepEqual(jobs, ["preflight", "build", "sign-app", "package", "sign-distribution", "verify"]);
  const section = (job) => {
    const start = workflow.indexOf(`\n  ${job}:\n`);
    const next = jobs[jobs.indexOf(job) + 1];
    return workflow.slice(start, next ? workflow.indexOf(`\n  ${next}:\n`) : undefined);
  };
  for (const job of jobs) {
    const body = section(job);
    const usesSecrets = /secrets\./.test(body);
    assert.equal(usesSecrets, job.startsWith("sign-"), `${job}: only submit jobs may reference secrets`);
    assert.equal(/\n {4}environment: /.test(body), job.startsWith("sign-"), `${job}: only submit jobs use protected environments`);
    assert.match(body, /timeout-minutes: \d+/);
    if (/actions\/checkout@/.test(body)) assert.match(body, /persist-credentials: false/);
    assert.doesNotMatch(body, /cache: npm/, `${job}: no dependency cache in signing builds`);
  }
  for (const job of ["sign-app", "sign-distribution"]) {
    const body = section(job);
    assert.match(body, /environment: \$\{\{ inputs\.mode == 'production' && 'signpath-production' \|\| 'signpath-test' \}\}/);
    assert.match(body, /wait-for-completion: true/);
    assert.match(body, /pe-signature\.mjs compare-dir/);
    assert.ok(body.indexOf("pe-signature.mjs compare-dir") < body.indexOf("actions/upload-artifact@"), "verify before re-uploading");
  }
  assert.match(section("preflight"), /node scripts\/signing\/signing-config\.mjs/);
  assert.match(section("build"), /PDFM_SIGN_MODE: signpath-capture/);
  assert.match(section("package"), /PDFM_SIGN_MODE: signpath-substitute/);
  const verify = section("verify");
  assert.match(verify, /verify-release-artifacts\.ps1 -Directory signed\/distribution/);
  assert.ok(verify.indexOf("verify-release-artifacts.ps1") < verify.indexOf("name: windows\n"), "publishable artefact only after verification");
  assert.match(verify, /if: inputs\.mode == 'production'\n\s+uses: actions\/upload-artifact@[a-f0-9]{40} # v7\.0\.2\n\s+with:\n\s+name: windows\n/);
  assert.match(verify, /if: inputs\.mode == 'test'\n\s+uses: actions\/upload-artifact@[a-f0-9]{40} # v7\.0\.2\n\s+with:\n\s+name: INTERNAL-TEST-SIGNED-windows-x64\n/);
});
