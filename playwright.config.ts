import { defineConfig, devices } from "@playwright/test"

/** The exported site in Chromium, Firefox and WebKit, on desktop and on phones, served by its Worker on the local Workers runtime, as Cloudflare serves it. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  timeout: 5 * 60_000,
  // A failing test keeps its trace, which shows each step, the page and the network as the test saw them
  use: { baseURL: "http://127.0.0.1:3000", trace: "retain-on-failure" },
  webServer: {
    command: "npx wrangler dev --config worker/wrangler.jsonc --ip 127.0.0.1 --port 3000 --show-interactive-dev-session=false",
    env: { WRANGLER_SEND_METRICS: "false" },
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium phone", use: { ...devices["Pixel 7"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "webkit phone", use: { ...devices["iPhone 15"] } },
  ],
})
