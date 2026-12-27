import { expect, test } from "@playwright/test"

import { allows, checkCrawlers, crawlers, strictest } from "../lib/crawlers.mjs"
import { previewSite } from "./fixtures"

type Response = (typeof previewSite.responses)[string] & { delay?: number }

/**
 * The example site behind a fetch that answers from its responses, as a static host does: a range with its part of the
 * body, and each answer after its delay on a clock the check reads. Every request lands in the list it returns.
 */
function serve(changes: Record<string, Response> = {}) {
  const responses: Record<string, Response> = { ...previewSite.responses, ...changes }
  const requests: { url: string; headers: Headers }[] = []
  let clock = 0
  const fetch = async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers)
    requests.push({ url, headers })
    const found = responses[new URL(url).pathname] ?? { status: 404, headers: { "content-type": "text/html" }, body: "" }
    const body = Buffer.from(found.body)
    const range = headers.get("range")?.match(/^bytes=(\d+)-(\d+)$/)
    clock += found.delay ?? 0
    // Answer a range with its part of the body, as a static host does
    if (range && found.status === 200) {
      const part = body.subarray(Number(range[1]), Number(range[2]) + 1)
      return new globalThis.Response(part, { status: 206, headers: { ...found.headers, "content-length": String(part.length) } })
    }
    return new globalThis.Response(found.status === 301 ? null : body, { status: found.status, headers: { ...found.headers, "content-length": String(body.length) } })
  }
  return { fetch, now: () => clock, requests }
}

/** The names of the crawlers a check found problems for. */
const failing = (problems: string[]) => [...new Set(problems.map((problem) => problem.split(":")[0]))].sort()

// A site that answers every crawler with each page, its tags and its picture passes for every crawler.
test("a site that serves every crawler its previews passes", async () => {
  const site = serve()

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(problems).toEqual([])
})

// Every crawler fetches every page the sitemap lists, with its own user agent.
test("every crawler fetches every sitemap page as itself", async () => {
  const site = serve()

  await checkCrawlers(previewSite.origin, site)

  const fetched = site.requests.filter(({ url }) => url === "https://example.com/docs").map(({ headers }) => headers.get("user-agent"))
  expect(fetched.sort()).toEqual(crawlers.map(({ agent }) => agent).sort())
})

// A page that answers with another status than 200 fails for every crawler.
test("a page that answers 404 fails for every crawler", async () => {
  const site = serve({ "/docs": { status: 404, headers: { "content-type": "text/html" }, body: "" } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(crawlers.map(({ name }) => name).sort())
})

// A page served as another type than HTML fails for every crawler.
test("a page served as plain text fails for every crawler", async () => {
  const site = serve({ "/docs": { ...previewSite.responses["/docs"], headers: { "content-type": "text/plain" } } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(crawlers.map(({ name }) => name).sort())
})

// A page the sitemap lists that redirects fails, since the sitemap names each page's canonical address.
test("a page that redirects fails for every crawler", async () => {
  const site = serve({ "/docs": { status: 301, headers: { location: "https://example.com/docs/" }, body: "" } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(crawlers.map(({ name }) => name).sort())
})

// A robots.txt that disallows one crawler fails that crawler alone.
test("a robots.txt that disallows one crawler fails it alone", async () => {
  const site = serve({ "/robots.txt": { status: 200, headers: { "content-type": "text/plain" }, body: "User-agent: LinkedInBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n" } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(["LinkedIn"])
})

// A crawler that reads part of a page asks for that part and finds the tags within it.
test("Slack asks for the first 32 KB of each page", async () => {
  const site = serve()

  await checkCrawlers(previewSite.origin, site)

  const slack = site.requests.find(({ url, headers }) => url === "https://example.com/docs" && headers.get("user-agent")?.startsWith("Slackbot"))
  expect(slack?.headers.get("range")).toBe("bytes=0-32768")
})

// Tags that follow more of the page than a crawler reads fail for that crawler alone.
test("tags after the first 32 KB fail for Slack alone", async () => {
  const filler = `<meta name="filler" content="${"x".repeat(40_000)}"/>`
  const site = serve({ "/docs": { ...previewSite.responses["/docs"], body: previewSite.previewPage("/docs", filler) } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(["Slack"])
})

// A picture larger than a platform takes fails for that platform alone.
test("a picture of 700 KB fails for WhatsApp alone", async () => {
  const card = Buffer.concat([previewSite.png(1200, 630), Buffer.alloc(700_000)])
  const site = serve({ "/card.0123abcd.png": { status: 200, headers: { "content-type": "image/png" }, body: card } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(["WhatsApp"])
})

// A picture narrower than a platform's large card fails for that platform alone.
test("a picture 800 px wide fails for iMessage alone", async () => {
  const site = serve({ "/card.0123abcd.png": { status: 200, headers: { "content-type": "image/png" }, body: previewSite.png(800, 420) } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(["iMessage"])
})

// A picture served as another type than an image fails for every crawler.
test("a picture served as HTML fails for every crawler", async () => {
  const site = serve({ "/card.0123abcd.png": { status: 200, headers: { "content-type": "text/html" }, body: previewSite.png(1200, 630) } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(crawlers.map(({ name }) => name).sort())
})

// A page that answers slower than a crawler waits fails for that crawler alone.
test("a page that answers after 6 s fails for Discord alone", async () => {
  const site = serve({ "/docs": { ...previewSite.responses["/docs"], delay: 6000 } })

  const problems = await checkCrawlers(previewSite.origin, site)

  expect(failing(problems)).toEqual(["Discord"])
})

// The group that names a crawler holds its rules, in place of the group for every crawler.
test("robots.txt applies the group that names the crawler", () => {
  const robots = "User-agent: *\nDisallow: /\n\nUser-agent: twitterbot\nAllow: /\n"

  expect(allows(robots, "Twitterbot", "/docs")).toBe(true)
  expect(allows(robots, "LinkedInBot", "/docs")).toBe(false)
})

// The longest rule that matches a path decides, and an allow wins a tie.
test("robots.txt applies the longest matching rule", () => {
  const robots = "User-agent: *\nDisallow: /docs\nAllow: /docs/public\nDisallow: /*.png$\n"

  expect(allows(robots, "Twitterbot", "/docs/public/page")).toBe(true)
  expect(allows(robots, "Twitterbot", "/docs/page")).toBe(false)
  expect(allows(robots, "Twitterbot", "/card.png")).toBe(false)
})

// The build holds every page to the fewest bytes any crawler reads and every picture to the lightest weight any takes.
test("the strictest limits are the fewest bytes read and the lightest picture taken", () => {
  const table = [{ reads: 1000, picture: { maxBytes: 5000 } }, { reads: 200 }, { picture: { maxBytes: 700 } }]

  const limits = strictest(table)

  expect(limits).toEqual({ head: 200, picture: 700 })
})

// The build's limits come from the crawlers that set them: Slack's 32 KB read and WhatsApp's picture weight.
test("Slack sets the head limit and WhatsApp the picture limit", () => {
  const byName = Object.fromEntries(crawlers.map((crawler) => [crawler.name, crawler]))

  const limits = strictest(crawlers)

  expect(limits).toEqual({ head: byName.Slack.reads, picture: byName.WhatsApp.picture?.maxBytes })
})
