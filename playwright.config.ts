import { defineConfig } from "@playwright/test";

export const LOW_END_PROJECT = "chromium-low";

const baseURL = "http://localhost:3200";

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.spec.ts",
  timeout: 90_000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  webServer: {
    // Run npm run build before starting the production server.
    command: "npm run start -- -p 3200",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  use: {
    baseURL,
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
  projects: [
    {
      name: LOW_END_PROJECT,
      use: {
        browserName: "chromium",
        launchOptions: { args: ["--enable-unsafe-swiftshader"] },
      },
    },
    {
      name: "webkit",
      testIgnore: "**/scene-gate.spec.ts",
      use: { browserName: "webkit" },
    },
  ],
});
