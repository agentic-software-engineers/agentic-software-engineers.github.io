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

/** Whether the page shows the phone layout, which lists the site's links and the docs in the menu drawer. */
const phone = (page: Page) => page.locator("header button[aria-label='Menu']").isVisible()

/** The docs page tree with every folder open: the sidebar on wide windows, the menu drawer on phones. */
async function sidebar(page: Page) {
  let tree = page.locator("#nd-sidebar")
  // Phones hold the tree in the drawer behind the header's menu button
  if (await phone(page)) {
    tree = page.locator("#nd-sidebar-mobile")
    if ((await tree.getAttribute("data-state")) !== "open") await page.locator("header button[aria-label='Menu']").click()
    await expect(tree).toHaveAttribute("data-state", "open")
  }
  for (let closed = tree.locator("[aria-expanded='false']:visible"); await closed.count(); ) await closed.first().click()
  return tree
}

test("the navigation leads to each page it lists", async ({ page }) => {
  const problems = watch(page)
  await page.goto("/", { waitUntil: "networkidle" })
  // Wide windows reach the docs through the navbar, phones through the drawer that lists them on every page
  if (!(await phone(page))) {
    await page.locator("header").getByRole("link", { name: "Docs", exact: true }).first().click()
    await expect(page).toHaveURL(/\/docs$/)
  }
  const hrefs = await (await sidebar(page)).locator("a[href^='/docs']").evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href")!))])
  expect(hrefs.length).toBeGreaterThan(0)
  const visited: string[] = []
  // Reach every page through the tree as it stands on the page before, opening its folders again each time
  for (const href of hrefs) {
    await (await sidebar(page)).locator(`a[href='${href}']`).first().click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect(page.locator("h1").first()).toBeVisible()
    visited.push(href)
  }
  expect(visited).toEqual(hrefs)
  expect(problems).toEqual([])
})
