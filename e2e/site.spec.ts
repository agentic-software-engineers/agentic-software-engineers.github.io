import { expect, type Page, test } from "@playwright/test"

/* A path whose last part has no file extension is a page, and everything else is a file the site serves */
const isPage = (path: string) => !/\.[a-z0-9]+$/i.test(path)

/** Every console error and uncaught exception on the page, each with the address it happened on. */
function watch(page: Page) {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${page.url()}: console error: ${message.text()}`)
  })
  page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.message}`))
  return problems
}

test("every page opens cleanly and every internal link leads somewhere", async ({ page, request, baseURL }) => {
  const problems = watch(page)
  const origin = new URL(baseURL!).origin
  const linkedFrom = new Map([["/", "the start"]])
  const queue = ["/"]
  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    const response = isPage(path) ? await page.goto(path, { waitUntil: "networkidle" }) : await request.get(path)
    if (!response?.ok()) {
      problems.push(`${path}, linked from ${linkedFrom.get(path)}: status ${response?.status()}`)
      continue
    }
    if (!isPage(path)) continue
    const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href))
    for (const href of hrefs) {
      const url = new URL(href)
      if (url.origin !== origin || linkedFrom.has(url.pathname)) continue
      linkedFrom.set(url.pathname, path)
      queue.push(url.pathname)
    }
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
