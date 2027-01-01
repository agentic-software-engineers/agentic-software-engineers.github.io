import { expect, test } from "@playwright/test"

import { visitors } from "./fixtures"

/* A docs page with commands for each platform */
const page = "/docs/o3s"

// The platform tabs offer every system the docs write commands for.
test("the platform tabs offer Linux, macOS and Windows", async ({ page: tab }) => {
  await tab.goto(page)

  const names = await tab.getByRole("navigation", { name: "Platform" }).getByRole("button").allTextContents()

  expect(names).toEqual(["Linux", "macOS", "Windows"])
})

// Each visitor sees the tab and the commands of their own system first.
for (const { platform, userAgent } of visitors) {
  test(`a visitor on ${platform} sees their own platform first`, async ({ browser }) => {
    const context = await browser.newContext({ userAgent })
    const tab = await context.newPage()

    await tab.goto(page)

    await expect(tab.locator("html")).toHaveAttribute("data-platform", platform)
    await expect(tab.locator(`[data-tab="${platform}"]`)).toHaveAttribute("aria-current", "true")
    await expect(tab.locator(`[data-only~="${platform}"]`).first()).toBeVisible()
    await context.close()
  })
}

// A chosen platform stays chosen on the next page the visitor opens.
test("a chosen platform stays chosen on the next page", async ({ page: tab }) => {
  await tab.goto(page)

  await tab.getByRole("navigation", { name: "Platform" }).getByRole("button", { name: "Windows" }).click()
  await tab.reload()

  await expect(tab.locator("html")).toHaveAttribute("data-platform", "windows")
  await expect(tab.locator('[data-only~="windows"]').first()).toBeVisible()
})
