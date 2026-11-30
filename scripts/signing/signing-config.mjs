// Preflight gate for Windows code signing. Decides, from trusted GitHub
// context and repository configuration only, whether a signing mode may run.
// Any doubt fails closed with an explicit message. No secret is read here:
// the API token is checked separately inside the protected environment job.
import { appendFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const TRUSTED_REPOSITORY = "bakodramane/pdf_manager";
export const PRODUCTION_REF = "refs/heads/main";
export const MODES = ["unsigned", "test", "production"];

const slug = /^[A-Za-z0-9._-]{1,100}$/; // SignPath slug characters (docs.signpath.io/projects)
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/;
const branchRef = /^refs\/heads\/[A-Za-z0-9._/-]{1,200}$/;

function value(env, name) {
  const raw = env[name];
  return typeof raw === "string" ? raw.trim() : "";
}

/**
 * @param {Record<string, string|undefined>} env GitHub context and repository variables.
 * @returns {{mode: string, enabled: boolean, policySlug?: string, ...}}
 */
export function resolveSigningConfig(env) {
  const errors = [];
  const mode = value(env, "SIGNING_MODE");
  if (!MODES.includes(mode)) {
    throw new Error(`Unknown signing mode "${mode}". Use one of: ${MODES.join(", ")}.`);
  }
  const version = value(env, "VERSION");
  if (!semver.test(version)) errors.push(`Invalid package version "${version}".`);
  if (mode === "unsigned") {
    if (errors.length) throw new Error(errors.join("\n"));
    return { mode, enabled: false, version };
  }

  // Trusted origin: only the canonical repository, never a fork or a PR.
  const repository = value(env, "REPOSITORY");
  const event = value(env, "EVENT_NAME");
  const ref = value(env, "REF");
  if (repository !== TRUSTED_REPOSITORY) errors.push(`Signing is only allowed in ${TRUSTED_REPOSITORY} (got "${repository}").`);
  if (value(env, "IS_FORK") !== "false") errors.push("Signing is never allowed from a fork.");
  if (event !== "workflow_dispatch") {
    errors.push(`Signing requires a manual workflow_dispatch run (got "${event}"); pull requests, pushes and tags never sign.`);
  }
  if (mode === "production" && ref !== PRODUCTION_REF) {
    errors.push(`Production signing is only allowed from ${PRODUCTION_REF} (got "${ref}").`);
  }
  if (mode === "test" && !branchRef.test(ref)) errors.push(`Test signing requires a branch of this repository (got "${ref}").`);

  // Explicit opt-in: signing stays disabled until the maintainer enables it.
  if (value(env, "SIGNPATH_ENABLED") !== "true") {
    errors.push("SignPath signing was requested but the repository variable SIGNPATH_ENABLED is not \"true\". See docs/signing/SIGNPATH_SETUP.md.");
  }
  const required = {
    SIGNPATH_ORGANIZATION_ID: guid,
    SIGNPATH_PROJECT_SLUG: slug,
    SIGNPATH_APP_ARTIFACT_CONFIGURATION_SLUG: slug,
    SIGNPATH_DISTRIBUTION_ARTIFACT_CONFIGURATION_SLUG: slug,
    [mode === "production" ? "SIGNPATH_RELEASE_POLICY_SLUG" : "SIGNPATH_TEST_POLICY_SLUG"]: slug,
  };
  for (const [name, format] of Object.entries(required)) {
    const current = value(env, name);
    if (!current) errors.push(`Missing repository variable ${name}.`);
    else if (!format.test(current)) errors.push(`Repository variable ${name} has an invalid format.`);
  }
  const test = value(env, "SIGNPATH_TEST_POLICY_SLUG");
  const release = value(env, "SIGNPATH_RELEASE_POLICY_SLUG");
  if (test && release && test.toLowerCase() === release.toLowerCase()) {
    errors.push("SIGNPATH_TEST_POLICY_SLUG and SIGNPATH_RELEASE_POLICY_SLUG must differ.");
  }
  if (value(env, "SIGNPATH_APP_ARTIFACT_CONFIGURATION_SLUG").toLowerCase()
    === value(env, "SIGNPATH_DISTRIBUTION_ARTIFACT_CONFIGURATION_SLUG").toLowerCase()
    && value(env, "SIGNPATH_APP_ARTIFACT_CONFIGURATION_SLUG")) {
    errors.push("The app and distribution artifact configuration slugs must differ.");
  }
  const publisher = value(env, "PDFM_EXPECTED_PUBLISHER");
  if (mode === "production" && !publisher) {
    errors.push("Missing PDFM_EXPECTED_PUBLISHER: set it to the subject of the certificate actually issued for this project (see docs/signing/SIGNPATH_SETUP.md).");
  }
  if (publisher && (publisher.length > 400 || /[\r\n"`$]/.test(publisher))) {
    errors.push("PDFM_EXPECTED_PUBLISHER contains unsupported characters.");
  }
  if (errors.length) throw new Error(errors.join("\n"));
  return {
    mode,
    enabled: true,
    version,
    organizationId: value(env, "SIGNPATH_ORGANIZATION_ID"),
    projectSlug: value(env, "SIGNPATH_PROJECT_SLUG"),
    policySlug: mode === "production" ? release : test,
    appArtifactConfigurationSlug: value(env, "SIGNPATH_APP_ARTIFACT_CONFIGURATION_SLUG"),
    distributionArtifactConfigurationSlug: value(env, "SIGNPATH_DISTRIBUTION_ARTIFACT_CONFIGURATION_SLUG"),
    expectedPublisher: publisher,
  };
}

const outputNames = {
  mode: "mode",
  version: "version",
  organizationId: "organization-id",
  projectSlug: "project-slug",
  policySlug: "policy-slug",
  appArtifactConfigurationSlug: "app-artifact-configuration-slug",
  distributionArtifactConfigurationSlug: "distribution-artifact-configuration-slug",
  expectedPublisher: "expected-publisher",
};

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const config = resolveSigningConfig(process.env);
    const lines = Object.entries(outputNames)
      .filter(([key]) => config[key] !== undefined && config[key] !== "")
      .map(([key, name]) => `${name}=${config[key]}`);
    if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");
    console.log(`Signing preflight passed: mode=${config.mode}${config.enabled ? `, policy=${config.policySlug}` : " (no signing)"}`);
  } catch (error) {
    for (const line of error.message.split("\n")) console.error(`::error::${line}`);
    process.exitCode = 1;
  }
}
