import { existsSync, readFileSync } from "node:fs"

import { type APIRequestContext, expect, type Locator, type Page, type Request, test } from "@playwright/test"

import { crawlers, strictest } from "../lib/crawlers.mjs"
import { missingTags, pngSize, readPreview } from "../lib/previews.mjs"

/* Every page the sitemap lists, by its path, with the day it names as the page's last change */
const sitemap = [...readFileSync("out/sitemap.xml", "utf8").matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(
  ([, url, lastmod]) => ({ path: new URL(url).pathname, lastmod }),
)
const pages = sitemap.map(({ path }) => path)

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
 * at the window's foot when the page is short and below the page when it is long. A canvas page fills the window
 * exactly instead, with no footer.
 */
async function frame(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    const mains = document.querySelectorAll("main").length
    // The page holds exactly one main landmark
    if (mains !== 1) problems.push(`${mains} main landmarks`)
    const footers = document.querySelectorAll("footer")
    const canvas = document.querySelector("[data-canvas]")
    // A canvas fills the window below the navbar and leaves no page to scroll and no footer
    if (canvas) {
      // The canvas carries no footer
      if (footers.length) problems.push(`${footers.length} footers on a canvas`)
      const bottom = canvas.getBoundingClientRect().bottom
      // The canvas ends at the window's foot
      if (Math.abs(bottom - innerHeight) > 1) problems.push(`the canvas ends at ${Math.round(bottom)} px, the window at ${innerHeight} px`)
      // The canvas page holds no more than the window
      if (document.documentElement.scrollHeight > innerHeight + 1) problems.push(`the canvas page scrolls to ${document.documentElement.scrollHeight} px`)
      return problems
    }
    // The page holds exactly one footer, which the rest of the frame is measured by
    if (footers.length !== 1) return [...problems, `${footers.length} footers`]
    const foot = footers[0].getBoundingClientRect().bottom + scrollY
    const end = Math.max(document.documentElement.scrollHeight, innerHeight)
    // The footer ends where the page or the window ends, whichever is lower
    if (Math.abs(foot - end) > 1) problems.push(`the footer ends at ${Math.round(foot)} px, the page at ${end} px`)
    return problems
  })
}

/**
 * Opens the page and waits until it shows what it loads lazily, so the next page change cuts no load short. A canvas
 * page loads its canvas only once it runs in the browser, and the canvas is ready once it draws its controls, or for a
 * terminal once it runs its menu, however long the browser takes to get there.
 */
async function open(page: Page, path: string) {
  const response = await page.goto(path, { waitUntil: "networkidle" })
  // A canvas page waits for its canvas, which loads after the page itself
  if (await page.locator("[data-canvas]").count()) {
    await page.getByRole("button", { name: "Fit to screen" }).or(page.locator("[data-terminal='running']")).waitFor()
  }
  return response
}

/** Whether the page shows the phone layout, which lists the site's links and the docs in the menu drawer. */
const phone = (page: Page) => page.locator("header button[aria-label='Menu']").isVisible()

/** Resolves once every finite animation in the element and below it has run its course, so the element holds still. */
const settled = (element: Locator) =>
  element.evaluate((node) =>
    Promise.allSettled(
      node
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished),
    ),
  )

/** The docs page tree with every folder open: the sidebar on wide windows, the menu drawer on phones. */
async function sidebar(page: Page) {
  const mobile = await phone(page)
  const tree = page.locator(mobile ? "#nd-sidebar-mobile" : "#nd-sidebar")
  // A folder opens from its button, or from its link when it has a page of its own
  const closed = tree.locator("[aria-expanded='false']:visible, [data-closed] > a:visible")
  // Open one folder at a time until every folder stands open
  for (;;) {
    // Phones hold the tree in the drawer behind the header's menu button, which closes again on every page change
    if (mobile && (await tree.getAttribute("data-state")) !== "open") {
      await page.locator("header button[aria-label='Menu']").click()
      await expect(tree).toHaveAttribute("data-state", "open")
    }
    // A folder still opening moves the folders below it, so each click waits for the tree to hold still
    await settled(tree)
    // The tree is ready once every folder stands open
    if (!(await closed.count())) return tree
    const folder = closed.first()
    const href = await folder.getAttribute("href")
    await folder.click()
    // A folder's own page loads first and marks its link as the current page, and on phones the drawer closes with it
    if (href) {
      await page.waitForURL(new RegExp(`${href}$`), { waitUntil: "commit" })
      await expect(tree.locator(`:is([data-open], [data-closed]) > a[href='${href}']`)).toHaveAttribute("aria-current", "page")
      // Phones wait for the drawer to close
      if (mobile) await expect(tree).toHaveAttribute("data-state", "closed")
    }
  }
}

/** The docs tree of the docs landing page, reached the way a reader reaches it on this window. */
/**
 * Follows the requests the page has in flight, and waits until it has had none for half a second, so a test leaves a
 * page only once leaving cancels nothing the page asked for.
 */
function requests(page: Page) {
  const open = new Set<Request>()
  page.on("request", (request) => open.add(request))
  page.on("requestfinished", (request) => open.delete(request))
  page.on("requestfailed", (request) => open.delete(request))
  return {
    async settled() {
      let quiet = Date.now()
      // Wait for half a second without a request in flight
      while (Date.now() - quiet < 500) {
        // Start the half second again while the page still waits for a request
        if (open.size) quiet = Date.now()
        await page.waitForTimeout(50)
      }
    },
  }
}

async function docsTree(page: Page) {
  await page.goto("/", { waitUntil: "networkidle" })
  // Wide windows reach the docs through the navbar, phones through the drawer that lists them on every page
  if (!(await phone(page))) {
    await page.locator("header").getByRole("link", { name: "Docs", exact: true }).first().click()
    await page.waitForURL(/\/docs$/, { waitUntil: "commit" })
  }
  return sidebar(page)
}

// Every page answers with success and runs free of console errors.
test("every page opens cleanly", async ({ page }) => {
  const problems = watch(page)

  // Visit each page and note any that answers with an error
  for (const path of pages) {
    const response = await open(page, path)
    // An answer outside the success range names its status
    if (!response?.ok()) problems.push(`${path}: status ${response?.status()}`)
  }

  expect(pages.length).toBeGreaterThan(0)
  expect(problems).toEqual([])
})

// Every page's address with a trailing slash leads to the page at its address without one, as the host redirects it.
test("every page answers at its address with a trailing slash too", async ({ request }) => {
  const problems: string[] = []

  // Request each page with a trailing slash and note where it ends and how it answers
  for (const path of pages.filter((path) => path !== "/")) {
    const response = await request.get(`${path}/`)
    const end = new URL(response.url()).pathname
    // The answer is the page itself, at its address without the slash
    if (!response.ok() || end !== path) problems.push(`${path}/: status ${response.status()} at ${end}`)
  }

  expect(problems).toEqual([])
})

// Every page names each stylesheet it applies in the page it first answers with, so the browser lays out everything the
// page draws once its styles have arrived.
test("every page brings its stylesheets with its first answer", async ({ page }) => {
  const problems: string[] = []

  // Visit each page and compare the stylesheets it applies with those its answer names
  for (const path of pages) {
    const answer = await (await open(page, path))!.text()
    const sent = [...answer.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(([, href]) => href)
    const applied = await page.locator("link[rel='stylesheet']").evaluateAll((links) => links.map((link) => link.getAttribute("href")!))
    problems.push(...applied.filter((href) => !sent.includes(href)).map((href) => `${path}: ${href} arrives after the page`))
  }

  expect(problems).toEqual([])
})

// Every page holds one main landmark and closes with its footer at the window's foot or below the page, and a canvas
// page fills the window instead.
test("every page holds one main landmark and closes with its footer or its canvas", async ({ page }) => {
  const problems: string[] = []

  // Visit each page and note what is wrong with its frame
  for (const path of pages) {
    await open(page, path)
    problems.push(...(await frame(page)).map((problem) => `${path}: ${problem}`))
  }

  expect(problems).toEqual([])
})

// Every page loads everything it shows from the site itself, including what loads lazily further down, and the site
// answers each of those requests with success.
test("every page loads from the site alone", async ({ page, baseURL }) => {
  const problems = new Set<string>()
  page.on("request", (request) => {
    const origin = new URL(request.url()).origin
    // Keep each origin beyond the site's own, with the page that asked for it
    if (origin !== new URL(baseURL!).origin && !request.url().startsWith("data:")) problems.add(`${page.url()}: ${origin}`)
  })
  page.on("response", (response) => {
    // Keep each request the site answers with an error, with the page that made it
    if (response.status() >= 400) problems.add(`${page.url()}: ${response.status()} for ${response.url()}`)
  })

  // Visit each page and scroll to its foot, so lazy pictures load too
  for (const path of pages) {
    await open(page, path)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForLoadState("networkidle")
  }

  expect([...problems]).toEqual([])
})

// Every page's link preview names the page's own address, title and description, and names the site apart from the
// title, which the page's title in the browser carries at its end.
test("every page previews itself", async ({ page }) => {
  const problems: string[] = []

  // Visit each page and compare its preview with the page
  for (const path of pages) {
    await page.goto(path, { waitUntil: "domcontentloaded" })
    const head = await page.evaluate(() => {
      const content = (selector: string) => document.head.querySelector(selector)?.getAttribute("content") ?? null
      return {
        url: content("meta[property='og:url']"),
        title: content("meta[property='og:title']"),
        siteName: content("meta[property='og:site_name']"),
        description: content("meta[property='og:description']"),
        pageTitle: document.title,
        pageDescription: content("meta[name='description']"),
      }
    })
    // The preview's address is the page's own
    if (new URL(head.url ?? "/", "http://site").pathname !== path) problems.push(`${path}: previews ${head.url}`)
    // The home page's title is the site's name, and every other page's title is the preview's title and the site's name
    const pageTitle = path === "/" ? head.title : `${head.title} | ${head.siteName}`
    // The preview names the site apart, and its title is the page's own part of the page's title
    if (!head.siteName || head.pageTitle !== pageTitle) problems.push(`${path}: previews the title ${head.title} of ${head.siteName}`)
    // The preview carries the page's description, which every page names
    if (!head.description || head.description !== head.pageDescription) problems.push(`${path}: previews the description ${head.description}`)
  }

  expect(problems).toEqual([])
})

/* The site's production origin, where the sitemap places every page */
const production = new URL(readFileSync("out/sitemap.xml", "utf8").match(/<loc>([^<]+)<\/loc>/)![1]).origin

/* The bytes of a page the most sparing crawler reads, and the weight of picture the most sparing one takes */
const limits = strictest(crawlers)

/** The link preview a page serves in the head of its HTML, as a crawler reads it with no script run. */
async function preview(request: APIRequestContext, path: string) {
  return readPreview((await (await request.get(path)).body()).toString("utf8"))
}

/** Each page's title and description as the head it serves names them, by the page's path. */
async function heads(request: APIRequestContext) {
  const found = new Map<string, { title: string; description: string | null }>()
  // Read the head each page serves
  for (const path of pages) {
    const { tags, title } = await preview(request, path)
    found.set(path, { title, description: tags.get("description") ?? null })
  }
  return found
}

/** The paths of the pages that share a value, each group named by the value they share. */
function shared(values: Map<string, string | null>) {
  const paths = Map.groupBy(values.keys(), (path) => values.get(path))
  return [...paths].filter(([, group]) => group.length > 1).map(([value, group]) => `${value}: ${group.join(", ")}`)
}

test.describe("every page's head", () => {
  let found: Awaited<ReturnType<typeof heads>>

  /* Read every page's head once, for each check below */
  test.beforeAll(async ({ playwright }, testInfo) => {
    const request = await playwright.request.newContext({ baseURL: testInfo.project.use.baseURL })
    found = await heads(request)
    await request.dispose()
  })

  // Every page carries a title of its own, which ends with the site's name, the title of the home page.
  test("every page names itself and the site in a title of its own", async () => {
    const site = found.get("/")?.title
    const titles = new Map([...found].map(([path, { title }]) => [path, title]))

    const unnamed = [...titles].filter(([path, title]) => path !== "/" && !title.endsWith(` | ${site}`)).map(([path, title]) => `${path}: ${title}`)

    expect(site).toBeTruthy()
    expect(shared(titles)).toEqual([])
    expect(unnamed).toEqual([])
  })

  // Every page carries a description of its own.
  test("every page describes itself in a description of its own", async () => {
    const descriptions = new Map([...found].map(([path, { description }]) => [path, description]))
    const missing = [...descriptions].filter(([, description]) => !description).map(([path]) => path)

    expect(missing).toEqual([])
    expect(shared(descriptions)).toEqual([])
  })
})

// Every page serves each tag a link preview reads, filled, in a head within the bytes messengers read, and a large card.
test("every page serves a complete link preview in its HTML head", async ({ request }) => {
  const problems: string[] = []

  // Read the head each page serves
  for (const path of pages) {
    const found = await preview(request, path)
    const { tags, size } = found
    problems.push(...missingTags(found).map((tag) => `${path}: serves no ${tag}`))
    // The preview shows its picture as a large card
    if (tags.get("twitter:card") !== "summary_large_image") problems.push(`${path}: twitter:card ${tags.get("twitter:card")}`)
    // The whole head stands within the bytes every crawler reads
    if (size > limits.head) problems.push(`${path}: the head ends after ${size} bytes`)
  }

  expect(problems).toEqual([])
})

// Every page's preview names the page's canonical address and its pictures by absolute https addresses on the site's host.
test("every page previews its canonical address and pictures on the site's host", async ({ request }) => {
  const problems: string[] = []

  // Compare each page's preview addresses with its canonical address and the site's host
  for (const path of pages) {
    const { tags, pictures, links } = await preview(request, path)
    const canonical = links.get("canonical")?.href
    const addresses = [canonical, tags.get("og:url"), tags.get("twitter:image"), ...pictures.map(({ url }) => url)].filter((url) => url !== undefined)

    // The preview's address is the page's canonical one
    if (!canonical || tags.get("og:url") !== canonical) problems.push(`${path}: og:url ${tags.get("og:url")}, canonical ${canonical}`)
    problems.push(...addresses.filter((url) => !URL.canParse(url) || new URL(url).origin !== production || !url.startsWith("https://")).map((url) => `${path}: names ${url}`))
  }

  expect(problems).toEqual([])
})

// Every page's preview opens on a 1200×630 card, and each of its pictures is a PNG light enough for every crawler, at an
// address named by its content, whose type, width and height tags match the file the site serves.
test("every page previews pictures that match their tags", async ({ request }) => {
  const problems: string[] = []

  // Load each picture every page's preview names
  for (const path of pages) {
    const { pictures } = await preview(request, path)
    // Check each picture against the file the site serves at its address
    for (const picture of pictures) {
      const response = await request.get(new URL(picture.url).pathname)
      const file = await response.body()
      const size = pngSize(file)

      // The picture's file name carries the hash of its content
      if (!/\/[\w-]+\.[\w~-]{8,}\.png$/.test(picture.url)) problems.push(`${path}: previews the picture at ${picture.url}`)
      // The picture loads with the type its tag names, small enough for every messenger
      if (!response.ok() || response.headers()["content-type"] !== picture.type) problems.push(`${path}: ${picture.url} answers ${response.status()} as ${response.headers()["content-type"]}, tagged ${picture.type}`)
      if (file.length >= limits.picture) problems.push(`${path}: ${picture.url} weighs ${file.length} bytes`)
      // The width and height the tags name are the picture's own, read from its PNG header
      if (size?.width !== Number(picture.width) || size?.height !== Number(picture.height)) problems.push(`${path}: ${picture.url} is ${size?.width}×${size?.height}, tagged ${picture.width}×${picture.height}`)
    }
    // The first picture is the large card
    if (pictures[0]?.width !== "1200" || pictures[0]?.height !== "630") problems.push(`${path}: opens on a ${pictures[0]?.width}×${pictures[0]?.height} picture`)
  }

  expect(problems).toEqual([])
})

/** The card a page's preview opens on: its product's card in the docs of a product the site serves a mark of, the ASE card elsewhere. */
function expectedCard(path: string) {
  const product = path.match(/^\/docs\/([^/]+)/)?.[1]
  // A page in a product's docs shows the product's mark, read from the marks the site serves
  return product && existsSync(`out/brand/marks/${product}.svg`) ? product : "ase"
}

// Every page in a product's docs previews the card of the product's mark, and every other page the ASE card.
test("every page previews the card of its product's mark", async ({ request }) => {
  const problems: string[] = []

  // Read the card each page's preview opens on, by the name its file carries in front of its hash
  for (const path of pages) {
    const { pictures } = await preview(request, path)
    const card = pictures[0]?.url.match(/\/([\w-]+)\.[\w~-]{8,}\.png$/)?.[1]

    if (card !== expectedCard(path)) problems.push(`${path}: previews the ${card} card, expected the ${expectedCard(path)} card`)
  }

  expect(problems).toEqual([])
})

// Every page links a square 180 px icon, which Messages shows when a preview's picture is too small.
test("every page links a 180 px apple-touch-icon", async ({ request }) => {
  const problems: string[] = []

  // Load the icon each page links
  for (const path of pages) {
    const icon = (await preview(request, path)).links.get("apple-touch-icon")
    const size = icon && pngSize(await (await request.get(icon.href)).body())

    // The icon is a square of 180 px
    if (size?.width !== 180 || size?.height !== 180) problems.push(`${path}: links the icon ${icon?.href} at ${size?.width}×${size?.height}`)
  }

  expect(problems).toEqual([])
})

/** The structured data a page should carry, by the schema.org types of its items: none on pages Google reads no type for. */
function expectedTypes(path: string) {
  // The home page names the site and the community behind it, a post is a blog post and a docs page an article
  if (path === "/") return ["Organization", "WebSite"]
  if (/^\/blog\/./.test(path)) return ["BlogPosting"]
  if (path === "/docs" || path.startsWith("/docs/")) return ["Article"]
  return []
}

/** Whatever is wrong with one item of a page's structured data, against the properties Google reads for its type and the picture the page's preview shows. */
function checkItem(item: Record<string, unknown>, path: string, lastmod: string | undefined, picture: string | null) {
  const problems: string[] = []
  const text = (key: string) => typeof item[key] === "string" && (item[key] as string).length > 0
  const address = (key: string) => text(key) && URL.canParse(item[key] as string)
  // Every item names itself and its address
  if (!text("name") && !text("headline")) problems.push(`${item["@type"]} names nothing`)
  if (!address("url")) problems.push(`${item["@type"]} has no address`)
  // The organization shows its logo
  if (item["@type"] === "Organization" && !address("logo")) problems.push("Organization has no logo")
  // An article stands at the page's own address, with the picture its preview shows and the day the sitemap names
  if (item["@type"] === "Article" || item["@type"] === "BlogPosting") {
    if (new URL(item.url as string).pathname !== path) problems.push(`${item["@type"]} stands at ${item.url}`)
    if (!address("image") || item.image !== picture) problems.push(`${item["@type"]} shows the image ${item.image}, its preview ${picture}`)
    if (item.dateModified !== lastmod) problems.push(`${item["@type"]} last changed ${item.dateModified}, the sitemap says ${lastmod}`)
  }
  // A post names the day it went out and each author by name and profile
  if (item["@type"] === "BlogPosting") {
    const authors = item.author as { name?: string; url?: string }[]
    if (!text("datePublished")) problems.push("BlogPosting names no day it went out")
    if (!authors?.length || authors.some((author) => !author.name || !author.url)) problems.push("BlogPosting names its authors incompletely")
  }
  return problems
}

// Every page carries the structured data of its kind, complete for Google and dated like the sitemap.
test("every page describes itself in structured data", async ({ page }) => {
  const problems: string[] = []

  // Visit each page and read the structured data it carries
  for (const { path, lastmod } of sitemap) {
    await page.goto(path, { waitUntil: "domcontentloaded" })
    const scripts = await page.locator("script[type='application/ld+json']").allTextContents()
    const picture = await page.locator("meta[property='og:image']").first().getAttribute("content")
    const items = scripts.map((script) => JSON.parse(script) as Record<string, unknown>).flatMap((data) => {
      // Each script speaks schema.org, as one item or a graph of them
      if (data["@context"] !== "https://schema.org") problems.push(`${path}: context ${data["@context"]}`)
      return (data["@graph"] as Record<string, unknown>[] | undefined) ?? [data]
    })
    const types = items.map((item) => item["@type"] as string).sort()
    // The page carries exactly the types its kind expects
    if (types.join() !== expectedTypes(path).join()) problems.push(`${path}: carries ${types.join() || "nothing"}`)
    problems.push(...items.flatMap((item) => checkItem(item, path, lastmod, picture).map((problem) => `${path}: ${problem}`)))
  }

  expect(problems).toEqual([])
})

/* Every blog post the sitemap lists, by its path */
const posts = pages.filter((path) => /^\/blog\/./.test(path))

/** The names a page's authors show, each with the profile it links to. */
const shownAuthors = (page: Page, scope: string) =>
  page.locator(`${scope} [data-slot='avatars'] > span a`).evaluateAll((links) => links.map((link) => ({ name: link.textContent, url: link.getAttribute("href") })))

/** A post's authors as its structured data names them and as the post and the blog show them, each by name and profile. */
async function authorLists(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" })
  const data = JSON.parse((await page.locator("script[type='application/ld+json']").first().textContent())!) as { author: { name: string; url: string }[] }
  const named = data.author.map(({ name, url }) => ({ name, url }))
  const onPost = await shownAuthors(page, "main header")
  await page.goto("/blog", { waitUntil: "domcontentloaded" })
  const onBlog = await shownAuthors(page, `main li:has(a[href='${path}'])`)
  return { named, onPost, onBlog }
}

// A post and the blog name each author as the post's structured data does, linked to the author's profile.
test("the blog names each author as the post's structured data does", async ({ page }) => {
  const problems: string[] = []

  // Read each post's authors from its structured data and compare them with the names on the post and on the blog
  for (const path of posts) {
    const { named, onPost, onBlog } = await authorLists(page, path)
    // Each place shows the authors by the same names and profiles as the structured data
    if (JSON.stringify(onPost) !== JSON.stringify(named)) problems.push(`${path}: shows ${JSON.stringify(onPost)}`)
    if (JSON.stringify(onBlog) !== JSON.stringify(named)) problems.push(`/blog for ${path}: shows ${JSON.stringify(onBlog)}`)
  }

  expect(posts).not.toHaveLength(0)
  expect(problems).toEqual([])
})

/* The order English readers expect names in, as the site's language sorts them */
const byName = new Intl.Collator("en")

/** The authors in alphabetical order of their names, and of their profiles where two share a name. */
const sortedByName = (authors: { name: string | null; url: string | null }[]) =>
  authors.toSorted((a, b) => byName.compare(a.name ?? "", b.name ?? "") || byName.compare(a.url ?? "", b.url ?? ""))

// A post, the blog and the post's structured data each list the post's authors alphabetically by name.
test("the blog lists each post's authors alphabetically by name", async ({ page }) => {
  const problems: string[] = []

  // Read each post's authors on the post, in its structured data and on the blog, and compare each list with its sorted order
  for (const path of posts) {
    const { named, onPost, onBlog } = await authorLists(page, path)
    // Each place lists the authors in the order of their names
    for (const [place, authors] of Object.entries({ "structured data": named, post: onPost, blog: onBlog })) {
      // Name each place whose order differs from the order of its names
      if (JSON.stringify(authors) !== JSON.stringify(sortedByName(authors))) problems.push(`${path}: the ${place} lists ${authors.map(({ name }) => name).join(", ")}`)
    }
  }

  expect(posts).not.toHaveLength(0)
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
    await page.waitForURL(new RegExp(`${href}$`), { waitUntil: "commit" })
    await expect(page.locator("h1").first()).toHaveText(title)
  }

  expect(problems).toEqual([])
})

/* The C4 levels in reading order, each named in the title of every view at that level */
const levels = ["Context", "Container", "Deployment"]

/* The links of the docs tree that lead to the site's canvas pages */
const mapLinks = "a[href^='/screens/'], a[href^='/architecture/'], a[href^='/terminal/']"

/* The o3s docs pages in the order the reader follows them, each with the address it keeps */
const o3sPages = [
  { title: "Introduction", href: "/docs/o3s" },
  { title: "Configuration", href: "/docs/o3s/configuration" },
  { title: "Comparison", href: "/docs/o3s/comparison" },
  { title: "Commands", href: "/docs/o3s/commands" },
]

/* The links of the folder that closes the o3s docs, sorted by name, each with the canvas page it opens */
const o3sInteractive = [
  { title: "Architecture", href: "/architecture/o3s" },
  { title: "Demo", href: "/terminal/o3s" },
  { title: "Screens", href: "/screens/o3s" },
]

/* The folders of the o3s docs, each by its name and an address it holds, the Guide folder once o3s groups its pages */
const o3sFolders = [
  { name: "Guide", href: "/docs/o3s/configuration" },
  { name: "Interactive", href: "/screens/o3s" },
]

/* The links of the architecture page to its views, in the bar over its canvas */
const viewTabs = "[data-canvas] nav[aria-label='Views'] a"

// The o3s docs list Introduction, Configuration, Comparison and Commands in this order, each at the address it has
// always had.
test("the o3s docs list their pages in order at their addresses", async ({ page }) => {
  const tree = await docsTree(page)

  const links = await tree.locator("a[href^='/docs/o3s']").evaluateAll((all) => all.map((link) => ({ title: link.textContent!.trim(), href: link.getAttribute("href")! })))

  expect(links.filter((link) => o3sPages.some(({ href }) => href === link.href))).toEqual(o3sPages)
})

// The o3s docs close on the Interactive folder, which links Architecture, Demo and Screens in this order.
test("the o3s docs close on the Interactive folder sorted by name", async ({ page }) => {
  const tree = await docsTree(page)

  const rows = await tree.locator("a[href='/screens/o3s']").evaluate((screens) => {
    let folder = screens.parentElement!
    // Climb to the folder that holds the link, the first one that holds a button too
    while (!folder.querySelector("button")) folder = folder.parentElement!
    return {
      title: folder.querySelector("button")!.textContent!.trim(),
      links: [...folder.querySelectorAll("a[href]")].map((link) => ({ title: link.textContent!.trim(), href: link.getAttribute("href")! })),
      last: folder.parentElement!.lastElementChild === folder,
    }
  })

  expect(rows).toEqual({ title: "Interactive", links: o3sInteractive, last: true })
})

// Each folder of the o3s docs closes from its button and opens again, the Interactive folder always among them.
test("each folder of the o3s docs closes and opens from its button", async ({ page }) => {
  const tree = await docsTree(page)
  const toggled: string[] = []

  // Close and open each folder the o3s docs show
  for (const { name, href } of o3sFolders) {
    const button = tree.getByRole("button", { name, exact: true })
    // Toggle only the folders this o3s commit holds
    if (!(await button.count())) continue
    await button.click()
    await expect(button).toHaveAttribute("aria-expanded", "false")
    await expect(tree.locator(`a[href='${href}']`)).toBeHidden()
    await button.click()
    await expect(button).toHaveAttribute("aria-expanded", "true")
    await expect(tree.locator(`a[href='${href}']`)).toBeVisible()
    toggled.push(name)
  }

  expect(toggled).toContain("Interactive")
})

// The docs overview shows a card for o3s, under the name its docs give it, that leads to its introduction.
test("the docs overview shows the o3s card", async ({ page }) => {
  await page.goto("/docs", { waitUntil: "domcontentloaded" })

  const card = page.locator("main a[href='/docs/o3s']").filter({ has: page.getByRole("heading", { name: "Open Secure Software Suite" }) })

  await expect(card).toBeVisible()
})

// Each map's link in the docs tree opens its page in the same tab.
test("the docs tree opens each map in the same tab", async ({ page, context }) => {
  const problems = watch(page)
  const loads = requests(page)
  const shown = (await docsTree(page)).locator(mapLinks).locator("visible=true")
  const links = await shown.evaluateAll((all) => all.map((link) => ({ text: link.textContent!, href: link.getAttribute("href")! })))
  expect(links.length).toBeGreaterThan(1)

  // Follow each map's link from the docs tree, reached again for every map at its place among the map links, as the
  // site's own links beside the tree lead to a map too and may share a map link's name
  for (const [index, { text, href }] of links.entries()) {
    const link = (await docsTree(page)).locator(mapLinks).locator("visible=true").nth(index)
    await expect(link).toHaveAttribute("href", href)
    await expect(link).not.toHaveAttribute("target", /./)
    await link.click()
    await page.waitForURL(new RegExp(`${href}$`), { waitUntil: "commit" })
    await expect(page.locator("[data-canvas]")).toBeVisible()
    // Leave the map only once its page loaded all it asked for, as a stylesheet cut short fails the page
    await loads.settled()
  }

  expect(context.pages()).toHaveLength(1)
  expect(problems).toEqual([])
})

/** The links to the views of the architecture page, each with its name and the hash it opens. */
async function views(page: Page) {
  await open(page, "/architecture/o3s")
  return page.locator(viewTabs).evaluateAll((links) => links.map((link) => ({ text: link.textContent!.trim(), hash: link.getAttribute("href")! })))
}

// The architecture page opens at its first view and links each of its views in C4 order.
test("the architecture page links each view in C4 order", async ({ page }) => {
  const tabs = await views(page)

  const order = tabs.map(({ text }) => levels.findIndex((level) => text.includes(level)))

  expect(tabs.length).toBeGreaterThan(1)
  expect(tabs.every(({ hash }) => /^#[\w-]+$/.test(hash))).toBe(true)
  expect(order).not.toContain(-1)
  expect(order).toEqual([...order].sort())
  await expect(page.locator(viewTabs).first()).toHaveAttribute("aria-current", "true")
})

// Each view's link shows the view on the same page and names it in the address.
test("the architecture page shows each view from its link", async ({ page }) => {
  const problems = watch(page)
  const tabs = await views(page)

  // Open each view from its link in the bar
  for (const { hash } of tabs) {
    await page.locator(`${viewTabs}[href='${hash}']`).click()

    await expect(page).toHaveURL(new RegExp(`/architecture/o3s${hash}$`))
    await expect(page.locator(`${viewTabs}[href='${hash}']`)).toHaveAttribute("aria-current", "true")
    await expect(page.locator(`[data-canvas] [data-view='${hash.slice(1)}']`)).toBeVisible()
  }

  expect(problems).toEqual([])
})

// Each view of the architecture opens from its own address, the page's address with the view's hash.
test("each architecture view opens from its address", async ({ page }) => {
  const tabs = await views(page)

  // Open each view's address afresh
  for (const { hash } of tabs) {
    await open(page, `/architecture/o3s${hash}`)

    await expect(page.locator(`${viewTabs}[href='${hash}']`)).toHaveAttribute("aria-current", "true")
    await expect(page.locator(`[data-canvas] [data-view='${hash.slice(1)}']`)).toBeVisible()
  }
})

// The architecture lives on one page, so the sitemap lists no address below it and none answers.
test("the architecture views have no addresses of their own", async ({ page, request }) => {
  const tabs = await views(page)

  const answers = await Promise.all(tabs.map(async ({ hash }) => (await request.get(`/architecture/o3s/${hash.slice(1)}`)).status()))

  expect(pages.filter((path) => path.startsWith("/architecture/o3s/"))).toEqual([])
  expect(answers.every((status) => status === 404)).toBe(true)
})

/** The addresses the footer of the page shown leads to, before and after it. */
const footer = (page: Page) => page.locator("main div.\\@container > a").evaluateAll((links) => links.map((link) => link.getAttribute("href")!))

// The footer of every docs page leads only to other docs pages.
test("the docs footer leads only to docs pages", async ({ page }) => {
  const problems: string[] = []

  // Read the footer of each docs page
  for (const path of docs) {
    await page.goto(path, { waitUntil: "domcontentloaded" })
    problems.push(...(await footer(page)).filter((href) => !href.startsWith("/docs")).map((href) => `${path}: leads to ${href}`))
  }

  expect(problems).toEqual([])
})

// The footer of a project's last docs page leads back to the page before it.
test("the last docs page of a project leads back to the page before it", async ({ page }) => {
  const pages = await (await docsTree(page)).locator("a[href^='/docs/o3s/']").evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href")!))])
  await page.goto(pages.at(-1)!)

  const hrefs = await footer(page)

  expect(hrefs).toEqual([pages.at(-2)])
})

/** Whether every node a canvas shows sits between its bar and its zoom group. */
const clear = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector(".ase-canvas-bar")!.getBoundingClientRect()
    const zoom = document.querySelector(".ase-canvas-zoom")!.getBoundingClientRect()
    const nodes = [...document.querySelectorAll(".react-flow__node")].map((node) => node.getBoundingClientRect())
    return nodes.every((node) => node.top >= bar.bottom && node.bottom <= zoom.top)
  })

// A canvas fitted to its content, on opening and from the fit button, keeps it clear of the bar and the zoom group, in
// the device's window and in a window so short that a large map fits only far out.
test("a fitted canvas keeps its content clear of its controls", async ({ page }) => {
  const canvases = pages.filter((path) => /^\/(architecture|screens)\//.test(path))
  expect(canvases.length).toBeGreaterThan(0)
  const { width, height } = page.viewportSize()!

  // Check every canvas in the device's window, then in the short one
  for (const size of [height, 400].map((tall) => ({ width, height: tall }))) {
    await page.setViewportSize(size)
    // Check each canvas as it opens, then zoom in and fit it again
    for (const path of canvases) {
      await open(page, path)
      await expect.poll(() => clear(page), { message: `${path} in ${size.height}px on opening` }).toBe(true)
      await page.getByRole("button", { name: "Zoom in" }).click()
      await page.getByRole("button", { name: "Zoom in" }).click()
      await page.getByRole("button", { name: "Fit to screen" }).click()

      await expect.poll(() => clear(page), { message: `${path} in ${size.height}px after fit` }).toBe(true)
    }
  }
})

/** The zoom a canvas shows, read from its viewport's scale. */
const zoom = (page: Page) =>
  page.locator(".ase-canvas .react-flow__viewport").first().evaluate((viewport) => new DOMMatrix(getComputedStyle(viewport).transform).a)

// A canvas zooms out until its whole content fits clear of its controls, and no further than xyflow's own smallest zoom
// where it fits at that.
test("a canvas zooms out as far as its whole content needs", async ({ page }) => {
  const canvases = pages.filter((path) => /^\/(architecture|screens)\//.test(path))
  expect(canvases.length).toBeGreaterThan(0)

  // Fit each canvas, then zoom out until the zoom holds
  for (const path of canvases) {
    await open(page, path)
    await page.getByRole("button", { name: "Fit to screen" }).click()
    await expect.poll(() => clear(page), { message: `${path} after fit` }).toBe(true)
    const fitted = await zoom(page)
    let least = fitted
    // Each step out lowers the zoom until it reaches the canvas's smallest
    for (let step = 0; step < 40; step++) {
      await page.getByRole("button", { name: "Zoom out" }).click()
      const next = await zoom(page)
      // The zoom holding marks the smallest
      if (next >= least) break
      least = next
    }

    expect(least, path).toBeCloseTo(Math.min(fitted, 0.5), 3)
  }
})

// The navbar lists the site's links in alphabetical order, in the header on wide windows and in the menu on phones.
test("the navbar lists its links alphabetically", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" })
  const names = await page.locator("header nav a:not([aria-label])").allTextContents()
  const menu = page.locator("header button[aria-label='Menu']")
  const mobile = await phone(page)
  // Phones show the navbar's links in the menu
  if (mobile) await menu.click()
  const shown = mobile ? page.locator("#nd-sidebar-mobile") : page.locator("header nav")

  const places = await Promise.all(names.map(async (name) => (await shown.getByText(name, { exact: true }).first().boundingBox())!))
  const order = places.map(({ x, y }) => (mobile ? y : x))

  expect(names).toEqual([...names].sort())
  expect(order).toEqual([...order].sort((a, b) => a - b))
})

/** How far the window stands scrolled once the page has drawn two frames. */
const scrolled = (page: Page) =>
  page.evaluate(() => new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(scrollY)))))

/* Links a reader follows from far down a page, each to a page of its own: through the navbar, from the blog to a post
   and from a docs page to the next one */
const journeys = [
  { name: "the navbar", from: "/docs/o3s/configuration", link: (page: Page) => page.getByRole("link", { name: "Blog", exact: true }).locator("visible=true").first() },
  { name: "the blog", from: "/blog", link: (page: Page) => page.locator("main ol a[href^='/blog/']").first() },
  { name: "the docs", from: "/docs/o3s/configuration", link: (page: Page) => page.locator("main div.\\@container > a").last() },
]

// A link to another page opens it at its top, however far down the page before stood scrolled.
test("a link opens its page at the top", async ({ page }) => {
  // A short window lets every page scroll, the blog with few posts too
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 })
  const problems: string[] = []

  // Follow each link from the foot of its page
  for (const { name, from, link } of journeys) {
    await page.goto(from, { waitUntil: "networkidle" })
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
    expect(await scrolled(page), `${from} scrolls`).toBeGreaterThan(0)
    // Phones reach the navbar's links through the menu
    if (name === "the navbar" && (await phone(page))) await page.locator("header button[aria-label='Menu']").click()
    const target = link(page)
    const href = (await target.getAttribute("href"))!
    await target.click()
    // The browser announces the new address as the page takes it, so the wait leaves the page free to render
    await page.waitForURL(new RegExp(`${href}$`), { waitUntil: "commit" })
    await expect(page.locator("h1").first()).toBeVisible()
    const top = await scrolled(page)
    // The new page stands at its top
    if (top !== 0) problems.push(`${name}: ${from} to ${href} opens ${top} px down`)
  }

  expect(problems).toEqual([])
})

// A post's citation reads as plain text, and each reference at the post's end links its title and address to the source.
test("a citation reads as text and each reference links its title and address to its source", async ({ page }) => {
  const citation = page.locator("article [id^='citation--']").first()
  const entries = page.locator("article > :last-child .csl-entry")

  await page.goto("/blog/our-future-arrived-early", { waitUntil: "networkidle" })

  await expect(citation).toHaveText("[1]")
  await expect(citation.locator("a")).toHaveCount(0)
  await expect(page.locator("article > h2:nth-last-child(2) > a")).toHaveText("References")
  await expect(entries).not.toHaveCount(0)
  // Each entry links its title and its address, both to the source the address names
  for (const entry of await entries.all()) {
    const [title, address] = await entry.getByRole("link").all()
    const href = (await address.getAttribute("href"))!
    const shown = (await address.textContent())!
    expect(new URL(href).protocol).toBe("https:")
    // A source with a DOI shows the DOI and links it at doi.org, and any other source shows the address it links
    if (href.startsWith("https://doi.org/")) {
      expect(href).toBe(`https://doi.org/${shown}`)
      await expect(entry).toContainText(`doi: ${shown}`)
    } else {
      expect(shown).toBe(href)
      await expect(entry).toContainText(`[Online]. Available: ${href}`)
    }
    await expect(title).toHaveAttribute("href", href)
    await expect(entry.locator(".csl-right-inline")).toContainText(`\u201c${await title.textContent()}`)
  }
})
