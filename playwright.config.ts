import { defineConfig, devices } from "@playwright/test"

/** The exported site in Chromium, Firefox and WebKit, served with clean URLs and its 404 page, as GitHub Pages serves it. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  timeout: 5 * 60_000,
  use: { baseURL: "http://127.0.0.1:3000" },
  webServer: {
    command: "npx serve out --config ../e2e/serve.json --listen 3000 --no-request-logging --no-port-switching",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
})
