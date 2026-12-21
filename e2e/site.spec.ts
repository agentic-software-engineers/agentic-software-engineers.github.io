import { readFileSync } from "node:fs"

import { expect, type Page, test } from "@playwright/test"

/* Every page the sitemap lists, by its path */
const pages = [...readFileSync("out/sitemap.xml", "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname)

/* Every docs page the sitemap lists, in order */
const docs = pages.filter((path) => path === "/docs" || path.startsWith("/docs/")).sort()

/** Every console error and uncaught exception on the page, each with the address it happened on. */
function watch(page: Page) {
  const problems: string[] = []
  page.on("console", (message) => {
    // Keep each console error with its address
    if (message.type() === "error") problems.push(`${page.url()}: console error: ${message.text()}`)
  })
  page.on("pageerror", (error) => problems.push(`${page.url()}: ${error.message}`))
  return problems
}

/**
 * Whatever is wrong with the page's frame: it holds one main landmark and one footer, and the footer closes the page,
 * at the window's foot when the page is short and below the page when it is long.
 */
async function frame(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    const mains = document.querySelectorAll("main").length
    // The page holds exactly one main landmark
    if (mains !== 1) problems.push(`${mains} main landmarks`)
    const footers = document.querySelectorAll("footer")
    // The page holds exactly one footer, which the rest of the frame is measured by
    if (footers.length !== 1) return [...problems, `${footers.length} footers`]
    const foot = footers[0].getBoundingClientRect().bottom + scrollY
    const end = Math.max(document.documentElement.scrollHeight, innerHeight)
    // The footer ends where the page or the window ends, whichever is lower
    if (Math.abs(foot - end) > 1) problems.push(`the footer ends at ${Math.round(foot)} px, the page at ${end} px`)
    return problems
  })
}

/** Whether the page shows the phone layout, which lists the site's links and the docs in the menu drawer. */
const phone = (page: Page) => page.locator("header button[aria-label='Menu']").isVisible()

/** The docs page tree with every folder open: the sidebar on wide windows, the menu drawer on phones. */
async function sidebar(page: Page) {
  const mobile = await phone(page)
  const tree = page.locator(mobile ? "#nd-sidebar-mobile" : "#nd-sidebar")
  // A folder opens from its button, or from its link when it has a page of its own
  const closed = tree.locator("[aria-expanded='false']:visible, [data-state='closed'] > a:visible")
  // Open one folder at a time until every folder stands open
  for (;;) {
    // Phones hold the tree in the drawer behind the header's menu button, which closes again on every page change
    if (mobile && (await tree.getAttribute("data-state")) !== "open") {
      await page.locator("header button[aria-label='Menu']").click()
      await expect(tree).toHaveAttribute("data-state", "open")
    }
    // The tree is ready once every folder stands open
    if (!(await closed.count())) return tree
    const folder = closed.first()
    const href = await folder.getAttribute("href")
    await folder.click()
    // A folder's own page loads first, and on phones the drawer closes with it
    if (href) {
      await expect(page).toHaveURL(new RegExp(`${href}$`))
      // Phones wait for the drawer to close
      if (mobile) await expect(tree).toHaveAttribute("data-state", "closed")
    }
  }
}

/** The docs tree of the docs landing page, reached the way a reader reaches it on this window. */
async function docsTree(page: Page) {
  await page.goto("/", { waitUntil: "networkidle" })
  // Wide windows reach the docs through the navbar, phones through the drawer that lists them on every page
  if (!(await phone(page))) {
    await page.locator("header").getByRole("link", { name: "Docs", exact: true }).first().click()
    await expect(page).toHaveURL(/\/docs$/)
  }
  return sidebar(page)
}

// Every page answers with success and runs free of console errors.
test("every page opens cleanly", async ({ page }) => {
  const problems = watch(page)

  // Visit each page and note any that answers with an error
  for (const path of pages) {
    const response = await page.goto(path, { waitUntil: "networkidle" })
    // An answer outside the success range names its status
    if (!response?.ok()) problems.push(`${path}: status ${response?.status()}`)
  }

  expect(pages.length).toBeGreaterThan(0)
  expect(problems).toEqual([])
})

// Every page holds one main landmark and closes with its footer at the window's foot or below the page.
test("every page holds one main landmark and closes with its footer", async ({ page }) => {
  const problems: string[] = []

  // Visit each page and note what is wrong with its frame
  for (const path of pages) {
    await page.goto(path, { waitUntil: "networkidle" })
    problems.push(...(await frame(page)).map((problem) => `${path}: ${problem}`))
  }

  expect(problems).toEqual([])
})

// The docs tree lists every docs page the sitemap holds, and nothing beyond them.
test("the docs tree lists every docs page", async ({ page }) => {
  const tree = await docsTree(page)

  const hrefs = await tree.locator("a[href^='/docs']").evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href")!))])

  expect(hrefs.sort()).toEqual(docs)
})

// Each link of the docs tree leads to its page, through the tree as it stands on the page before.
test("the docs tree leads to each page it lists", async ({ page }) => {
  const problems = watch(page)
  await docsTree(page)

  // Follow each page's link, opening the tree's folders again on every page, until the page shows the title it names
  for (const href of docs) {
    const link = (await sidebar(page)).locator(`a[href='${href}']`).first()
    const title = (await link.innerText()).trim()
    await link.click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect(page.locator("h1").first()).toHaveText(title)
  }

  expect(problems).toEqual([])
})
