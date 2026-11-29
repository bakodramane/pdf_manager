import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4183/pdf_manager/";

export default defineConfig({
  testDir: "e2e",
  testMatch: /site(-pwa)?\.spec\.ts/,
  timeout: 45_000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    browserName: process.env.SITE_BROWSER === "firefox" ? "firefox" : "chromium",
    channel: process.env.SITE_BROWSER === "msedge" ? "msedge" : undefined,
    trace: "off",
  },
  webServer: [
    { command: "node scripts/serve-pages.mjs 4183 /pdf_manager/", url: baseURL + "site/" },
    { command: "node scripts/serve-pages.mjs 4184 /preview/other/", url: "http://127.0.0.1:4184/preview/other/site/" },
  ].map((server) => ({ ...server, reuseExistingServer: !process.env.CI, timeout: 30_000 })),
});
