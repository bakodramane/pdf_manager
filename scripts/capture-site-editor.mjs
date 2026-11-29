// Build and serve dist/ first. Capture only project-owned, synthetic documents.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

const [output, channel] = process.argv.slice(2);
if (!output) throw new Error("Usage: capture-site-editor.mjs OUTPUT [msedge]");
await mkdir(output, { recursive: true });

const browser = await chromium.launch(channel ? { channel } : {});
try {
  for (const lang of ["en", "fr"]) {
    const fr = lang === "fr";
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const ink = rgb(0.13, 0.10, 0.30);
    const purple = rgb(0.33, 0.25, 0.81);
    const titles = fr ? ["Atlas du littoral", "Sites de suivi", "Observations", "État du littoral", "Notes de terrain", "Synthèse"]
      : ["Coastal field atlas", "Monitoring sites", "Observations", "Coastal survey", "Field notes", "Summary"];
    for (const [index, title] of titles.entries()) {
      const page = doc.addPage([390, 510]);
      page.drawRectangle({ x: 23, y: 464, width: 344, height: 1, color: purple });
      page.drawText(fr ? "CARNET SCIENTIFIQUE  /  EXEMPLE" : "FIELD HANDBOOK  /  SAMPLE", { x: 24, y: 477, size: 10, font: bold, color: purple });
      page.drawText(title, { x: 24, y: 412, size: 25, font: bold, color: ink });
      page.drawRectangle({ x: 24, y: 186, width: 342, height: 183, color: rgb(0.91, 0.89, 0.98) });
      for (let bar = 0; bar < 7; bar++) {
        page.drawRectangle({
          x: 46 + 44 * bar, y: 204, width: 26, height: 32 + ((index * 47 + bar * 37) % 116),
          color: bar % 3 === 0 ? purple : rgb(0.59, 0.56, 0.81),
        });
      }
      for (const [line, text] of (fr
        ? ["Données fictives pour la démonstration.", "Exemple de fiche de suivi en zone côtière."]
        : ["Synthetic data for demonstration.", "Example coastal monitoring field sheet."]).entries()) {
        page.drawText(text, { x: 24, y: 154 - line * 20, size: 11, font, color: ink });
      }
      page.drawText(String(index + 1), { x: 345, y: 26, size: 10, font, color: ink });
    }
    const context = await browser.newContext({ viewport: { width: 1200, height: 810 }, colorScheme: "light" });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4173/pdf_manager/?lang=" + lang);
    await page.locator('input[type="file"][accept="application/pdf"]').first().setInputFiles({
      name: fr ? "atlas-du-littoral.pdf" : "coastal-field-atlas.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await doc.save()),
    });
    await page.locator('img[src^="data:image"]').last().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(output, "editor-" + lang + ".png"), animations: "disabled" });
    await context.close();
  }
} finally {
  await browser.close();
}
