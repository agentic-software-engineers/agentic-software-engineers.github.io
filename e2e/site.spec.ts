import { readFileSync } from "node:fs"

import { expect, type Page, test } from "@playwright/test"

/* Every page the sitemap lists, by its path */
const pages = [...readFileSync("out/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname)

/** Every console error and uncaught exception on the page, each with the address it happened on. */
function watch(page: Page) {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${page.url()}: console error: ${message.text()}`)
  })
  page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.message}`))
  return problems
}

test("every page opens cleanly", async ({ page }) => {
  expect(pages.length).toBeGreaterThan(0)
  const problems = watch(page)
  for (const path of pages) {
    const response = await page.goto(path, { waitUntil: "networkidle" })
    if (!response?.ok()) problems.push(`${path}: status ${response?.status()}`)
  }
  expect(problems).toEqual([])
})

test("the navigation leads to each page it lists", async ({ page }) => {
  const problems = watch(page)
  await page.goto("/", { waitUntil: "networkidle" })
  await page.locator("header").getByRole("link", { name: "Docs", exact: true }).first().click()
  await expect(page).toHaveURL(/\/docs$/)
  const sidebar = page.locator("#nd-sidebar")
  // open every folder, so each page the sidebar lists has its link in view
  for (let closed = sidebar.locator("[aria-expanded='false']"); await closed.count(); ) await closed.first().click()
  const hrefs = await sidebar.locator("a[href^='/']").evaluateAll((links) => links.map((link) => link.getAttribute("href")!))
  expect(hrefs.length).toBeGreaterThan(0)
  for (const href of hrefs) {
    const link = sidebar.locator(`a[href='${href}']`).first()
    if (!(await link.isVisible())) continue
    await link.click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect(page.locator("h1").first()).toBeVisible()
  }
  expect(problems).toEqual([])
})
