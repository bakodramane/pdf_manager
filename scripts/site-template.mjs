import { EDITOR, PROJECT } from "./site-release.mjs";

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

export function render(lang, release) {
  const fr = lang === "fr";
  const prefix = fr ? "../" : "./";
  const enUrl = EDITOR + "site/";
  const frUrl = enUrl + "fr/";
  const title = fr ? "PDF Manager · Éditeur de PDF libre" : "PDF Manager · Free, open-source PDF editor";
  const description = fr ? "Modifiez vos PDF et reconnaissez le texte hors ligne."
    : "Edit PDFs on your device with offline text recognition.";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${fr ? frUrl : enUrl}">
<link rel="alternate" hreflang="en" href="${enUrl}">
<link rel="alternate" hreflang="fr" href="${frUrl}">
<link rel="alternate" hreflang="x-default" href="${enUrl}">
<link rel="icon" href="${prefix}assets/icon.png">
<link rel="stylesheet" href="${prefix}assets/site.css">
</head>
<body>
<header><a href="${fr ? "../" : "fr/"}" hreflang="${fr ? "en" : "fr"}" lang="${fr ? "en" : "fr"}">${fr ? "English" : "Français"}</a></header>
<main>
<h1>${fr ? "Vos PDF. Votre appareil. Votre confidentialité." : "Your PDFs. Your device. Your privacy."}</h1>
<p>${escapeHtml(description)}</p>
<p><a href="${prefix}../">${fr ? "Ouvrir l’éditeur web" : "Open web editor"}</a></p>
<h2>${fr ? "Téléchargements" : "Downloads"}</h2>
<p><a href="${release.url}">${escapeHtml(release.tag)}</a></p>
<ul>${release.assets.map((asset) => `<li><a href="${asset.url}">${escapeHtml(asset.name)}</a></li>`).join("")}</ul>
</main>
<footer><a href="${PROJECT}">GitHub</a></footer>
</body>
</html>
`;
}
