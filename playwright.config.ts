import { defineConfig, devices } from "@playwright/test";

// Feature 027: phones turned sideways. Heights are 500 px or less, which switches the app to its compact layout.
const landscapeViewports = [
  { name: "landscape-740x360", width: 740, height: 360 },
  { name: "landscape-844x390", width: 844, height: 390 },
  { name: "landscape-915x412", width: 915, height: 412 },
  { name: "landscape-956x440", width: 956, height: 440 },
];

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "mobile",
      testIgnore: /landscape-layout\.spec\.ts/,
      use: { ...devices["iPhone 13"], viewport: { width: 360, height: 800 } },
    },
    ...landscapeViewports.map(({ name, width, height }) => ({
      name,
      testMatch: /(landscape-layout|tab-highlight)\.spec\.ts/,
      use: { ...devices["iPhone 13"], viewport: { width, height }, screen: { width, height } },
    })),
    {
      name: "desktop",
      testMatch: /landscape-layout\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: "corepack pnpm exec next dev -p 3000",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
  },
});
