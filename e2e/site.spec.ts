import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import axe from "axe-core";

const routes = ["site/", "site/fr/"];
const production = "https://bakodramane.github.io/pdf_manager/";
const signingLabels = {
  unsigned: ["Unsigned executable", "Exécutable non signé"],
  unknown: ["Signing unverified", "Signature non vérifiée"],
  "signed-verified": ["Authenticode checked", "Signature Authenticode contrôlée"],
} as const;
const release = JSON.parse(await readFile(new URL("../website/data/release.json", import.meta.url), "utf8")) as {
  assets: { url: string; sha256: string; signing?: { status: keyof typeof signingLabels } }[];
};

const codeSigning = JSON.parse(await readFile(new URL("../website/data/code-signing.json", import.meta.url), "utf8")) as {
  status: "preparing" | "applied" | "accepted" | "active";
};

test("both static languages, anchors and downloads work without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  for (const [index, route] of routes.entries()) {
    const response = await page.goto(route.slice(0, -1));
    expect(response?.status()).toBe(200);
    expect(page.url()).toBe(baseURL + route);
    await expect(page.locator("html")).toHaveAttribute("lang", index ? "fr" : "en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(index ? "Votre confidentialité" : "Your privacy");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", production + route);
    for (const [language, path] of [["en", "site/"], ["fr", "site/fr/"], ["x-default", "site/"]]) {
      await expect(page.locator('link[hreflang="' + language + '"]')).toHaveAttribute("href", production + path);
    }
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/site\/assets\/editor-(en|fr)\.webp$/);
    await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute("content", /default-src 'none'/);
    for (const anchor of await page.locator('a[href^="#"]').evaluateAll((links) => links.map((link) => link.getAttribute("href")))) {
      await expect(page.locator(anchor!)).toHaveCount(1);
    }
    await expect(page.locator("a.button").first()).toHaveAttribute("href", index ? "../../" : "./../");
    for (const [status, labels] of Object.entries(signingLabels)) {
      const count = release.assets.filter((asset) => asset.signing?.status === status).length;
      await expect(page.getByText(labels[index], { exact: true })).toHaveCount(count);
    }
    const signingBlock = page.locator("#code-signing");
    await expect(signingBlock).toHaveAttribute("data-status", codeSigning.status);
    await expect(signingBlock.locator('a[href$="docs/signing/CODE_SIGNING_POLICY.md"]')).toHaveCount(1);
    await expect(signingBlock.locator(`a[href$="docs/signing/VERIFY_WINDOWS_SIGNATURE${index ? ".fr" : ""}.md"]`)).toHaveCount(1);
    const acknowledged = codeSigning.status === "active";
    await expect(signingBlock.getByText("Free code signing provided by SignPath.io", { exact: false })).toHaveCount(acknowledged ? 1 : 0);
    const publishedLinks = page.locator('#verify a[href*="/releases/download/"]');
    const actualLinks = await publishedLinks.evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    expect(actualLinks).toEqual(release.assets.map((asset) => asset.url));
    expect(await page.locator("#verify .asset-list code").allTextContents()).toEqual(release.assets.map((asset) => asset.sha256));
    const toggle = page.locator("#verify summary");
    await toggle.click();
    await expect(page.locator("#verify code").first()).toBeVisible();
    await page.locator("a.language").click();
    expect(page.url()).toBe(baseURL + routes[1 - index]);
  }
  await context.close();
});

test("project and alternate base are routable and return real 404s", async ({ request, baseURL }) => {
  for (const base of [baseURL!, "http://127.0.0.1:4184/preview/other/"]) {
    const editor = await request.get(base);
    expect(editor.status()).toBe(200);
    expect(await editor.text()).toContain("noindex, nofollow");
    for (const route of routes) {
      const response = await request.get(base + route);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("text/html");
    }
    expect((await request.get(base + "site/assets/editor-en.webp")).headers()["content-type"]).toBe("image/webp");
    expect((await request.get(base + "site/missing/")).status()).toBe(404);
    expect((await request.get(base + "site-other/")).status()).toBe(404);
    expect((await request.get(base + "site/%2e%2e%5cpackage.json")).status()).toBe(404);
  }
});

test("responsive layouts, keyboard navigation, accessibility and network isolation", async ({ page, baseURL }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  for (const route of routes) {
    requests.length = 0;
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.goto(route);
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    await page.locator("#help summary").first().focus();
    await page.keyboard.press("Space");
    await expect(page.locator("#help details").first()).toHaveAttribute("open", "");
    await page.locator("#verify summary").click();
    for (const width of [320, 375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      expect(await page.locator("html").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.locator("html").evaluate((element) => { element.style.fontSize = "200%"; });
    await page.setViewportSize({ width: 640, height: 850 });
    expect(await page.locator("html").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(640);
    await page.locator("html").evaluate((element) => { element.style.removeProperty("font-size"); });
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 950 });
      await page.evaluate(axe.source);
      const violations = await page.evaluate(async () => {
        const { violations } = await (window as Window & { axe?: typeof axe }).axe!.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] });
        return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }));
      });
      expect(violations).toEqual([]);
    }
    expect(requests.filter((url) => !url.startsWith(baseURL + "site/"))).toEqual([]);
    expect(await page.locator("script").count()).toBe(0);
    expect(await page.locator('link[rel="manifest"]').count()).toBe(0);
  }
});

test("capture the review screenshots when an output directory is requested", async ({ page }) => {
  const output = process.env.SITE_SCREENSHOTS;
  test.skip(!output, "Set SITE_SCREENSHOTS to capture review images");
  await mkdir(output!, { recursive: true });
  for (const [index, route] of routes.entries()) {
    for (const [label, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 844]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(route);
      await page.locator(".hero-image img").evaluate((image: HTMLImageElement) => image.decode());
      await page.screenshot({ path: join(output!, `${index ? "fr" : "en"}-${label}.png`), animations: "disabled" });
    }
  }
});
