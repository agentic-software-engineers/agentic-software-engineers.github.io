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

/**
 * Whatever is wrong with the page's frame: it holds one main landmark and one footer, and the footer closes the page,
 * at the window's foot when the page is short and below the page when it is long. A canvas page fills the window
 * exactly instead, with no footer.
 */
async function frame(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    const mains = document.querySelectorAll("main").length
    if (mains !== 1) problems.push(`${mains} main landmarks`)
    const footers = document.querySelectorAll("footer")
    // A canvas fills the window below the navbar and leaves no page to scroll and no footer
    const canvas = document.querySelector("[data-canvas]")
    if (canvas) {
      if (footers.length) problems.push(`${footers.length} footers on a canvas`)
      const bottom = canvas.getBoundingClientRect().bottom
      if (Math.abs(bottom - innerHeight) > 1) problems.push(`the canvas ends at ${Math.round(bottom)} px, the window at ${innerHeight} px`)
      if (document.documentElement.scrollHeight > innerHeight + 1) problems.push(`the canvas page scrolls to ${document.documentElement.scrollHeight} px`)
      return problems
    }
    if (footers.length !== 1) return [...problems, `${footers.length} footers`]
    const foot = footers[0].getBoundingClientRect().bottom + scrollY
    const end = Math.max(document.documentElement.scrollHeight, innerHeight)
    if (Math.abs(foot - end) > 1) problems.push(`the footer ends at ${Math.round(foot)} px, the page at ${end} px`)
    return problems
  })
}

test("every page opens cleanly", async ({ page }) => {
  expect(pages.length).toBeGreaterThan(0)
  const problems = watch(page)
  for (const path of pages) {
    const response = await page.goto(path, { waitUntil: "networkidle" })
    if (!response?.ok()) problems.push(`${path}: status ${response?.status()}`)
    problems.push(...(await frame(page)).map((problem) => `${path}: ${problem}`))
  }
  expect(problems).toEqual([])
})

/** Whether the page shows the phone layout, which lists the site's links and the docs in the menu drawer. */
const phone = (page: Page) => page.locator("header button[aria-label='Menu']").isVisible()

/** The docs page tree with every folder open: the sidebar on wide windows, the menu drawer on phones. */
async function sidebar(page: Page) {
  const mobile = await phone(page)
  const tree = page.locator(mobile ? "#nd-sidebar-mobile" : "#nd-sidebar")
  // A folder opens from its button, or from its link when it has a page of its own
  const closed = tree.locator("[aria-expanded='false']:visible, [data-state='closed'] > a:visible")
  for (;;) {
    // Phones hold the tree in the drawer behind the header's menu button, which closes again on every page change
    if (mobile && (await tree.getAttribute("data-state")) !== "open") {
      await page.locator("header button[aria-label='Menu']").click()
      await expect(tree).toHaveAttribute("data-state", "open")
    }
    if (!(await closed.count())) return tree
    const folder = closed.first()
    const href = await folder.getAttribute("href")
    await folder.click()
    // A folder's own page loads first, and on phones the drawer closes with it
    if (href) {
      await expect(page).toHaveURL(new RegExp(`${href}$`))
      if (mobile) await expect(tree).toHaveAttribute("data-state", "closed")
    }
  }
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
  // The tree lists every docs page the sitemap holds, and nothing beyond them
  expect([...hrefs].sort()).toEqual(pages.filter((path) => path === "/docs" || path.startsWith("/docs/")).sort())
  // Reach every page through the tree as it stands on the page before, opening its folders again each time
  for (const href of hrefs) {
    await (await sidebar(page)).locator(`a[href='${href}']`).first().click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect(page.locator("h1").first()).toBeVisible()
  }
  expect(problems).toEqual([])
})

/** Whether every node a canvas shows sits between its bar and its zoom group. */
const clear = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector(".ase-canvas-bar")!.getBoundingClientRect()
    const zoom = document.querySelector(".ase-canvas-zoom")!.getBoundingClientRect()
    const nodes = [...document.querySelectorAll(".react-flow__node")].map((node) => node.getBoundingClientRect())
    return nodes.every((node) => node.top >= bar.bottom && node.bottom <= zoom.top)
  })

// A canvas fitted to its content, on opening and from the fit button, keeps it clear of the bar and the zoom group
test("a fitted canvas keeps its content clear of its controls", async ({ page }) => {
  const canvases = pages.filter((path) => /^\/(architecture|screens)\//.test(path))
  expect(canvases.length).toBeGreaterThan(0)

  // Each canvas is checked as it opens, then zoomed in and fitted again
  for (const path of canvases) {
    await page.goto(path, { waitUntil: "networkidle" })
    await expect(page.getByRole("button", { name: "Fit to screen" })).toBeVisible()
    await expect.poll(() => clear(page), { message: `${path} on opening` }).toBe(true)
    await page.getByRole("button", { name: "Zoom in" }).click()
    await page.getByRole("button", { name: "Zoom in" }).click()
    await page.getByRole("button", { name: "Fit to screen" }).click()

    await expect.poll(() => clear(page), { message: `${path} after fit` }).toBe(true)
  }
})
