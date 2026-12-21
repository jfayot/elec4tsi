import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    channel: existsSync("/Applications/Google Chrome.app")
      ? "chrome"
      : undefined,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1380, height: 940 } } },
    {
      name: "mobile",
      grepInvert: /Corpus/,
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
