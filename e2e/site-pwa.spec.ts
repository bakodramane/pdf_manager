import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { writeSamplePdf, writeScannedPdf } from "./fixtures";

test("an installed old worker waits for user activation, then leaves the site uncached", async ({ browser, baseURL }) => {
  const current = await readFile("pages-dist/sw.js", "utf8");
  const routeBypass = /^ {2}if \(isProductSite\(path\)\) return;.*\r?\n/m;
  expect(current).toMatch(routeBypass);
  // Restore the old unconditional in-scope navigation fallback while serving
  // the same editor bundle. A unique version models the original shell cache.
  const previous = current.replace(routeBypass, "").replace(/^const VERSION = "[a-f0-9]+";/m, 'const VERSION = "legacy-fixture";');
  let upgrade = false;
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url!, baseURL).pathname;
    if (pathname === "/pdf_manager/sw.js" || pathname === "/unrelated/sw.js") {
      response.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" });
      response.end(pathname.startsWith("/unrelated/") ? "// Independent service worker" : upgrade ? current : previous);
      return;
    }
    try {
      const upstream = await fetch(new URL(request.url!, baseURL), { redirect: "manual" });
      response.writeHead(upstream.status, Object.fromEntries(upstream.headers));
      response.end(Buffer.from(await upstream.arrayBuffer()));
    } catch {
      response.writeHead(502).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No fixture server address");
  const origin = "http://127.0.0.1:" + address.port;
  const editor = origin + "/pdf_manager/";
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(editor);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await page.evaluate(async () => {
      await caches.open("unrelated-fixture");
      await navigator.serviceWorker.register("/unrelated/sw.js");
    });
    const marketing = await context.newPage();
    const intercepted = await marketing.goto(editor + "site/");
    expect((await intercepted?.text()) ?? "").toContain("noindex, nofollow");
    await marketing.close();

    await page.locator('input[type="file"][accept="application/pdf"]').first().setInputFiles(await writeSamplePdf(2));
    await expect(page.getByText(/^2 pages$/).first()).toBeVisible();
    upgrade = true;
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await expect(page.getByText(/new version of PDF Manager is ready/i)).toBeVisible();
    await expect(page.getByText(/^2 pages$/).first()).toBeVisible();
    await page.getByRole("button", { name: "Export" }).first().click();
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download edited PDF" }).click();
    const download = await downloaded;
    expect((await PDFDocument.load(await readFile((await download.path())!))).getPageCount()).toBe(2);
    await expect(page.getByRole("button", { name: "Reload now" })).toBeVisible();
    await Promise.all([
      page.waitForEvent("framenavigated", { predicate: (frame) => frame === page.mainFrame() }),
      page.getByRole("button", { name: "Reload now" }).click(),
    ]);
    await expect(page.getByRole("heading", { name: "PDF Manager" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reload now" })).toHaveCount(0);
    expect(await page.evaluate(() => caches.keys())).not.toContain("pdfm-shell-legacy-fixture");

    const fresh = await context.newPage();
    for (const route of ["site", "site/", "site/fr/", "%73ite/fr/"]) {
      await fresh.goto(editor + route);
      await expect(fresh.getByRole("heading", { level: 1 })).toContainText(route.endsWith("fr/") ? "Votre confidentialité" : "Your privacy");
    }
    const [css] = await Promise.all([
      fresh.waitForResponse((response) => response.url() === editor + "site/assets/site.css"),
      fresh.goto(editor + "site/fr/"),
    ]);
    expect(css.headers()["content-type"]).toContain("text/css");
    expect(await css.text()).toContain("--accent");
    const nearbyEditor = await fresh.goto(editor + "site-other/");
    expect((await nearbyEditor?.text()) ?? "").toContain("noindex, nofollow");
    await fresh.close();

    const cacheState = await page.evaluate(async () => {
      const names = await caches.keys();
      const paths = (await Promise.all(names.filter((name) => name.startsWith("pdfm-")).map(async (name) =>
        (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname)))).flat();
      return { names, paths };
    });
    expect(cacheState.paths.length).toBeGreaterThan(10);
    expect(cacheState.paths.filter((path) => /\/site(?:\/|$)|\.pdf$/i.test(path))).toEqual([]);
    expect(cacheState.names).toContain("unrelated-fixture");

    await page.getByRole("button", { name: "Offline use" }).click();
    await expect(page.getByText("The application is ready to work offline.")).toBeVisible();
    await page.getByRole("button", { name: "Make available offline" }).nth(0).click();
    await expect(page.getByText(/^English \(.*\) — available offline$/)).toBeVisible();
    await page.getByRole("button", { name: "Make available offline" }).click();
    await expect(page.getByText(/^French \(.*\) — available offline$/)).toBeVisible();
    await page.keyboard.press("Escape");
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "PDF Manager" })).toBeVisible();
    const bilingualScan = await writeScannedPdf(["The wind blows from the coast.", "Le cœur de Montréal reste animé."]);
    await page.locator('input[type="file"][accept="application/pdf"]').first().setInputFiles(bilingualScan);
    await page.getByRole("button", { name: "Recognise text" }).first().click();
    await page.getByLabel("Language of the document").selectOption("eng+fra");
    await page.getByRole("button", { name: "Recognise text", exact: true }).last().click();
    await expect(page.getByText("1 page(s) recognised, 0 skipped (already text), 0 failed.")).toBeVisible({ timeout: 45_000 });
    await page.getByText(/^Page 1 ·/).click();
    const recognised = await page.getByLabel("Recognised text of page 1").inputValue();
    expect(recognised).toContain("coast");
    expect(recognised).toContain("Montréal");
    await context.setOffline(false);

    await page.getByRole("button", { name: "Offline use" }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Remove offline data" }).click();
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(["unrelated-fixture"]);
    await expect.poll(() => page.evaluate(async () =>
      (await navigator.serviceWorker.getRegistrations()).map((registration) => new URL(registration.scope).pathname)
    )).toEqual(["/unrelated/"]);
  } finally {
    await context.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
