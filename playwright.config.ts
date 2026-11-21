import { defineConfig, devices } from "@playwright/test";

const baseURL = new URL(process.env.SIKATRI_E2E_URL ?? "http://localhost:3107");
if (baseURL.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(baseURL.hostname)) {
  throw new Error("Playwright Sikatri harus menggunakan server uji loopback.");
}

export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    ...devices["Pixel 5"],
    viewport: { width: 360, height: 800 },
    baseURL: baseURL.origin,
    actionTimeout: 12_000,
    navigationTimeout: 15_000,
    trace: "retain-on-failure",
    launchOptions: { executablePath: process.env.SIKATRI_E2E_BROWSER },
  },
});
