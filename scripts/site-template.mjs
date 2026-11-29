import { copy } from "./site-copy.mjs";
import { EDITOR, PROJECT } from "./site-release.mjs";

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

const html = escapeHtml;
const sections = ["features", "downloads", "guide", "privacy", "help"];
const repoFile = (path) => PROJECT + "/blob/main/" + path;
const arrow = '<span aria-hidden="true">↗</span>';
const featureArt = [
  '<rect x="4" y="6" width="12" height="14" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12M7 10h6m-6 4h6"/>',
  '<path d="m5 16-1 4 4-1L20 7l-3-3L5 16Zm9-9 3 3M11 20h9"/>',
  '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M7 9h10m-5 0v7"/>',
  '<path d="M4 5l6 6m0-5v5H5m15 8-6-6m5 0h-5v5"/>',
  '<path d="M6 7h13m-4-4 4 4-4 4m3 6H5m4-4-4 4 4 4"/>',
  '<path d="M7 4h7l4 4v12H7ZM14 4v5h4m-8 4h5m-5 3h3"/>',
];
const icon = (content) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
const disclosures = (entries) => entries.map(([question, answer]) =>
  `<details><summary>${html(question)}</summary><p>${html(answer)}</p></details>`).join("\n");

function downloadCentre(c, lang, release, editor, signing) {
  const fmt = new Intl.NumberFormat(lang);
  const mb = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  const formatDay = (value) => new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    dateStyle: "long", timeZone: "UTC",
  }).format(new Date(value));
  const size = (asset) => mb.format(asset.bytes / 1_000_000) + (lang === "fr" ? " Mo" : " MB");
  const assets = Object.fromEntries(release.assets.map((asset) => [asset.kind, asset]));
  const [browser, recommended, browserBody] = c.editions.browser;
  const channel = c.channel[release.prerelease ? "beta" : "stable"];
  const command = `-LiteralPath '.\\${assets.installer.name}'`;
  const windowsCard = (kind) => {
    const [title, platform, body] = c.editions[kind];
    const asset = assets[kind];
    const [status, advice] = c.signing[asset.signing.status];
    return `<article class="edition">
      <p class="edition-meta">${html(platform)} · ${html(channel)}</p>
      <h3>${html(title)}</h3>
      <p>${html(body)}</p>
      <div class="signing ${asset.signing.status === "signed-verified" ? "verified" : ""}"><strong>${html(status)}</strong><p>${html(advice)}</p></div>
      <a class="button button-secondary" href="${html(asset.url)}" aria-label="${html(c.download + " · " + title + " · " + size(asset))}">${html(c.download + " · " + size(asset))} ${arrow}</a>
    </article>`;
  };
  const [web, selfHost, webBody] = c.editions.web;
  return `<section class="downloads band" id="downloads" aria-labelledby="downloads-title">
  <div class="wrap section-inner">
    <div class="section-heading">
      <h2 id="downloads-title">${html(c.downloadsTitle)}</h2>
      <p><span class="channel">${html(channel)}</span> ${html(c.releaseLabel)}
        <a href="${html(release.url)}">${html(release.tag)}</a>
        · ${html(c.published)} <time datetime="${html(release.publishedAt)}">${html(formatDay(release.publishedAt))} (UTC)</time></p>
    </div>
    <div class="edition-grid">
      <article class="edition featured">
        <p class="edition-meta">${html(recommended)}</p>
        <h3>${html(browser)}</h3>
        <p>${html(browserBody)}</p>
        <a class="button button-primary" href="${editor}">${html(c.editor)} ${arrow}</a>
      </article>
      ${windowsCard("installer")}
      ${windowsCard("portable")}
    </div>
    <div class="self-host">
      <div><p class="edition-meta">${html(selfHost)}</p><h3>${html(web)}</h3><p>${html(webBody)}</p></div>
      <a class="button button-secondary" href="${html(assets.web.url)}" aria-label="${html(c.download + " · " + web + " · " + size(assets.web))}">${html(c.download + " · " + size(assets.web))} ${arrow}</a>
    </div>
    <p class="downloads-guide"><a href="${repoFile("docs/release/README.md")}">${html(c.guide)}</a></p>
    <div class="code-signing" id="code-signing" data-status="${html(signing.status)}">
      <h3>${html(c.codeSigning.title)}</h3>
      <p>${html(c.codeSigning.status[signing.acknowledge ? "active" : signing.status === "active" ? "accepted" : signing.status])}</p>
      ${signing.acknowledge ? `<p>${html(c.codeSigning.activeAdvice)}</p>` : ""}
      <p><a href="${repoFile("docs/signing/CODE_SIGNING_POLICY.md")}">${html(c.codeSigning.policy)}</a>
        · <a href="${repoFile(lang === "fr" ? "docs/signing/VERIFY_WINDOWS_SIGNATURE.fr.md" : "docs/signing/VERIFY_WINDOWS_SIGNATURE.md")}">${html(c.codeSigning.verify)}</a></p>
    </div>
    <details class="technical" id="verify">
      <summary>${html(c.technical)}</summary>
      <div class="technical-body">
        <p>${html(c.technicalIntro)} <a href="${repoFile("docs/release/verify.md")}">${html(c.provenance)}</a></p>
        <pre><code>Get-FileHash -Algorithm SHA256 ${html(command)}
Get-AuthenticodeSignature ${html(command)} | Format-List Status,StatusMessage,SignerCertificate</code></pre>
        <ul class="asset-list">${release.assets.map((asset) => `<li>
          <a href="${html(asset.url)}">${html(c.assetNames[asset.kind])}</a>
          <div class="filename">${html(asset.name)}</div>
          <span>${html(c.fileSize)} · ${html(fmt.format(asset.bytes))} ${html(c.bytes)}</span>
          <div>SHA-256 <code>${html(asset.sha256)}</code></div>
        </li>`).join("")}</ul>
      </div>
    </details>
    <p class="release-links">${html(c.verified)} <time datetime="${html(release.verifiedOn)}">${html(formatDay(release.verifiedOn))}</time>
      · <a href="${html(release.url)}">${html(c.releaseNotes)}</a> · <a href="${PROJECT}/releases">${html(c.allReleases)}</a></p>
  </div>
</section>`;
}

export function render(lang, release, signing) {
  if (!signing || typeof signing.acknowledge !== "boolean") throw new Error("Validated code-signing status is required");
  const c = copy[lang];
  const fr = lang === "fr";
  const prefix = fr ? "../" : "./";
  const editor = prefix + "../";
  const alternateLang = fr ? "en" : "fr";
  const english = EDITOR + "site/";
  const french = english + "fr/";
  const canonical = fr ? french : english;
  const imagePath = "assets/editor-" + lang + ".webp";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<title>${html(c.title)}</title>
<meta name="description" content="${html(c.description)}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="en" href="${english}">
<link rel="alternate" hreflang="fr" href="${french}">
<link rel="alternate" hreflang="x-default" href="${english}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="PDF Manager">
<meta property="og:title" content="${html(c.title)}">
<meta property="og:description" content="${html(c.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${fr ? "fr_FR" : "en_GB"}">
<meta property="og:locale:alternate" content="${fr ? "en_GB" : "fr_FR"}">
<meta property="og:image" content="${english + imagePath}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="810">
<meta property="og:image:alt" content="${html(c.imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${prefix}assets/app-icon.png">
<link rel="stylesheet" href="${prefix}assets/site.css">
</head>
<body>
<a class="skip" href="#main">${html(c.skip)}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="./"><img src="${prefix}assets/app-icon.png" alt="" width="36" height="36"> PDF Manager</a>
    <nav aria-label="${fr ? "Navigation principale" : "Main navigation"}">
      ${c.nav.map((label, i) => `<a href="#${sections[i]}">${html(label)}</a>`).join("")}
    </nav>
    <div class="header-links">
      <a href="${PROJECT}">GitHub ${arrow}</a>
      <a class="language" href="${fr ? "../" : "fr/"}" hreflang="${alternateLang}" lang="${alternateLang}">${fr ? "English" : "Français"}</a>
    </div>
  </div>
</header>
<main id="main" tabindex="-1">
  <div class="hero-band">
    <section class="wrap hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <h1 id="hero-title">${c.tagline.map((line) => `<span>${html(line)}</span>`).join(" ")}</h1>
        <p>${html(c.intro)}</p>
        <div class="hero-actions">
          <a class="button button-primary" href="${editor}">${html(c.editor)} ${arrow}</a>
          <a class="button button-secondary" href="#downloads">${html(c.windows)}</a>
        </div>
      </div>
      <figure class="hero-image">
        <img src="${prefix + imagePath}" alt="${html(c.imageAlt)}" width="1200" height="810" fetchpriority="high">
        <figcaption>${html(c.caption)}</figcaption>
      </figure>
    </section>
    <div class="trust-band">
      <ul class="wrap trust-list">${c.trust.map((item) => `<li>${icon('<path d="m5 12 4 4L19 6"/>')} ${html(item)}</li>`).join("")}</ul>
    </div>
  </div>

  <section class="wrap section-inner" id="features" aria-labelledby="features-title">
    <div class="section-heading"><h2 id="features-title">${html(c.featuresTitle)}</h2></div>
    <div class="feature-grid">${c.features.map(([title, description], i) => `<article>
      <div class="feature-icon">${icon(featureArt[i])}</div><h3>${html(title)}</h3><p>${html(description)}</p>
    </article>`).join("")}</div>
    <details class="limits"><summary>${html(c.limitsTitle)}</summary><ul>${c.limits.map((item) => `<li>${html(item)}</li>`).join("")}</ul></details>
  </section>

  ${downloadCentre(c, lang, release, editor, signing)}

  <section class="wrap section-inner" id="guide" aria-labelledby="guide-title">
    <div class="section-heading"><h2 id="guide-title">${html(c.howTitle)}</h2><p>${html(c.useCases)}</p></div>
    <ol class="steps">${c.steps.map(([title, description]) => `<li><h3>${html(title)}</h3><p>${html(description)}</p></li>`).join("")}</ol>
    <div class="questions">${disclosures(c.recipes)}</div>
  </section>

  <section class="privacy band" id="privacy" aria-labelledby="privacy-title">
    <div class="wrap section-inner">
      <div class="section-heading"><h2 id="privacy-title">${html(c.privacyTitle)}</h2></div>
      <div class="privacy-copy">${c.privacy.map((paragraph) => `<p>${html(paragraph)}</p>`).join("")}
      <p><a href="${repoFile("PRIVACY.md") + (fr ? "#confidentialité" : "")}">${html(c.privacyPolicy)}</a></p></div>
    </div>
  </section>

  <section class="wrap section-inner" id="help" aria-labelledby="help-title">
    <div class="section-heading"><h2 id="help-title">${html(c.helpTitle)}</h2></div>
    <div class="questions">${disclosures(c.faq)}</div>
    <p class="support">${html(c.supportText)}</p>
    <ul class="link-row">
      <li><a href="${repoFile("SUPPORT.md")}">${html(c.links.support)}</a></li>
      <li><a href="${PROJECT}/issues">${html(c.links.issues)}</a></li>
      <li><a href="${repoFile("SECURITY.md")}">${html(c.links.security)}</a></li>
    </ul>
  </section>
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <p>${html(c.credit)} <a href="https://github.com/bakodramane">Dramane Bako</a>.</p>
    <ul class="link-row">
      <li><a href="${repoFile("LICENSE")}">${html(c.links.licence)}</a></li>
      <li><a href="${PROJECT}">${html(c.links.source)}</a></li>
      <li><a href="${repoFile("CONTRIBUTING.md")}">${html(c.links.contributing)}</a></li>
    </ul>
  </div>
</footer>
</body>
</html>
`;
}
