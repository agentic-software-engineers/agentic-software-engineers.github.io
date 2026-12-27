/**
 * The crawlers that draw link previews, each with the user agent it sends and the limits it reads a page and its
 * pictures within, every one named with its source, and the check that fetches a live site as each of them would.
 */
import { missingTags, pngSize, readPreview } from "./previews.mjs"

/** Sizes in bytes, in the decimal units the platforms write them in, which keeps each limit at its strictest reading. */
const KB = 1000
const MB = 1000 * KB

/**
 * @typedef {object} Crawler
 * @property {string} name The platform, as problems name it.
 * @property {string} agent The user agent the crawler fetches pages with.
 * @property {string} [pictureAgent] The user agent the crawler fetches pictures with, when it differs.
 * @property {string[]} robots The product tokens of robots.txt groups the crawler reads.
 * @property {number} [reads] The bytes of a page the crawler reads, within which every tag stands.
 * @property {string} [range] The range of a page the crawler asks for.
 * @property {number} [timeout] The milliseconds the crawler waits for an answer.
 * @property {{ maxBytes?: number, minWidth?: number, minHeight?: number, maxAspect?: number }} [picture] The pictures the crawler takes.
 */

/** @type {Crawler[]} */
export const crawlers = [
  {
    name: "Discord",
    // https://opengraphplus.com/consumers/discord/crawling
    agent: "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    robots: ["Discordbot"],
    // About a 5 s timeout (https://opengraphplus.com/consumers/discord/crawling)
    timeout: 5000,
  },
  {
    name: "iMessage",
    // The agent of the sender's device (https://opengraphplus.com/consumers/apple/crawling)
    agent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
    robots: ["facebookexternalhit", "Facebot", "Twitterbot"],
    // At least 900 px wide (https://developer.apple.com/documentation/technotes/tn3156-create-rich-previews-for-messages)
    picture: { minWidth: 900 },
  },
  {
    name: "LinkedIn",
    // https://opengraphplus.com/consumers/linkedin/crawling
    agent: "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
    robots: ["LinkedInBot"],
    // Under 5 MB (https://www.linkedin.com/help/linkedin/answer/a521928)
    picture: { maxBytes: 5 * MB },
  },
  {
    name: "Mastodon",
    // Mastodon 5.0.4 on http.rb 5.3.1, from an example instance, as Mastodon::Version.user_agent and FetchLinkCardService
    // build it (https://github.com/mastodon/mastodon/blob/v5.0.4/app/services/fetch_link_card_service.rb)
    agent: "Mastodon/5.0.4 (http.rb/5.3.1; +https://example.com/) Bot",
    robots: ["Mastodon"],
    // Reads the first megabyte (https://github.com/mastodon/mastodon/blob/v5.0.4/app/lib/request.rb)
    reads: 1024 * 1024,
  },
  {
    name: "Meta",
    // Facebook, Messenger and WhatsApp Business (https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers)
    agent: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    robots: ["facebookexternalhit"],
    // Tags within the first 1 MB (https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers)
    reads: 1 * MB,
    // Under 8 MB, at least 600x315 for the large card (https://developers.facebook.com/documentation/sharing/webmasters/images)
    picture: { maxBytes: 8 * MB, minWidth: 600, minHeight: 315 },
  },
  {
    name: "Slack",
    // https://api.slack.com/robots
    agent: "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    pictureAgent: "Slack-ImgProxy 0.19 (+https://api.slack.com/robots)",
    robots: ["Slack-ImgProxy", "Slackbot-LinkExpanding"],
    // Asks for the first 32 KB alone (https://opengraphplus.com/consumers/slack/crawling)
    range: "bytes=0-32768",
    reads: 32769,
  },
  {
    name: "Telegram",
    // https://www.humansecurity.com/learn/blog/crawlers-list-known-bots-guide/
    agent: "TelegramBot (like TwitterBot)",
    robots: ["TelegramBot"],
    // Under 5 MB (https://opengraphplus.com/consumers/telegram/caching)
    picture: { maxBytes: 5 * MB },
  },
  {
    name: "WhatsApp",
    // The agent of the sender's device, documented as the pattern WhatsApp/2.x
    // (https://www.humansecurity.com/learn/blog/crawlers-list-known-bots-guide/), here as a real string from PostHog's list
    // of bot user agents (https://github.com/PostHog/posthog/blob/fb73e314913e79efd10f7291669ab9ac19a05bbc/products/web_analytics/backend/hogql_queries/bot_ua_fixtures.py)
    agent: "WhatsApp/2.23.2.79 A",
    robots: ["WhatsApp"],
    // The head within the first 300 KB, pictures under 600 KB, at least 300 px wide and at most 4:1
    // (https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews)
    reads: 300 * KB,
    picture: { maxBytes: 600 * KB, minWidth: 300, maxAspect: 4 },
  },
  {
    name: "X",
    // https://developer.x.com/en/docs/x-for-websites/cards/overview/markup, from the archived 2024 docs
    agent: "Twitterbot/1.0",
    robots: ["Twitterbot"],
    // Under 5 MB, at least 300x157 (https://developer.x.com/en/docs/x-for-websites/cards/overview/markup)
    picture: { maxBytes: 5 * MB, minWidth: 300, minHeight: 157 },
  },
]

/**
 * The strictest limits of a crawler table, which the build holds every page to: the fewest bytes of a page any crawler
 * reads, within which every head ends, and the lightest picture any crawler takes, which every picture stays under.
 * @param {Pick<Crawler, "reads" | "picture">[]} table
 */
export function strictest(table) {
  return {
    head: Math.min(...table.map(({ reads }) => reads ?? Infinity)),
    picture: Math.min(...table.map(({ picture }) => picture?.maxBytes ?? Infinity)),
  }
}

/**
 * Whether robots.txt lets the crawler of a product token fetch a path, as RFC 9309 reads it: the groups that name the
 * token, or else the groups for every crawler, and of their rules the longest that matches, an allow winning a tie.
 * @param {string} robots
 * @param {string} token
 * @param {string} path
 */
export function allows(robots, token, path) {
  /** @type {{ agents: string[], rules: { allow: boolean, pattern: string }[] }[]} */
  const groups = []
  let agentLines = false
  // Gather each group, consecutive user-agent lines opening a new one
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = line.replace(/#.*/, "").match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? []
    const name = key?.toLowerCase()
    // Add an agent to the open group, or open a group after rules
    if (name === "user-agent") {
      if (!agentLines) groups.push({ agents: [], rules: [] })
      groups.at(-1).agents.push(value.toLowerCase())
    } else if ((name === "allow" || name === "disallow") && groups.length && value) {
      groups.at(-1).rules.push({ allow: name === "allow", pattern: value })
    }
    agentLines = name === "user-agent"
  }
  const named = groups.filter(({ agents }) => agents.includes(token.toLowerCase()))
  const rules = (named.length ? named : groups.filter(({ agents }) => agents.includes("*"))).flatMap(({ rules }) => rules)
  const matching = rules.filter(({ pattern }) => patternRegex(pattern).test(path))
  const decisive = matching.sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow))[0]
  return decisive?.allow ?? true
}

/** A robots.txt path pattern as a regular expression, * standing for any characters and a closing $ for the path's end. */
function patternRegex(pattern) {
  const end = pattern.endsWith("$")
  const body = (end ? pattern.slice(0, -1) : pattern).split("*").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*")
  return new RegExp(`^${body}${end ? "$" : ""}`)
}

/** The first bytes of a response's body, up to the limit, leaving the rest unread. */
async function readUpTo(response, limit = Infinity) {
  const chunks = []
  let length = 0
  // Read chunks until the body ends or the limit is reached
  for await (const chunk of response.body ?? []) {
    chunks.push(chunk)
    length += chunk.length
    // Stop reading once the crawler has what it reads
    if (length >= limit) break
  }
  return Buffer.concat(chunks).subarray(0, limit)
}

/** An address fetched as a crawler, with its answer, the bytes the crawler reads of its body and the milliseconds it took. */
async function fetchAs({ fetch, now }, url, agent, { range, reads } = {}) {
  const start = now()
  // A range counts the bytes of the page itself only when they arrive unencoded
  const headers = range ? { "user-agent": agent, range, "accept-encoding": "identity" } : { "user-agent": agent }
  const response = await fetch(url, { headers, redirect: "manual", signal: AbortSignal.timeout(30_000) })
  const body = await readUpTo(response, reads)
  return { response, body, elapsed: now() - start }
}

/** Whatever is wrong with an answer's status, type and time for the crawler, which takes the asked part of a range as whole. */
function checkAnswer(crawler, { response, elapsed }, type, range) {
  const problems = []
  const served = response.headers.get("content-type") ?? ""
  // A redirect names where it leads, and any other status than the whole or the asked part names itself
  if (response.status >= 300 && response.status < 400) problems.push(`redirects to ${response.headers.get("location")}`)
  else if (response.status !== 200 && !(range && response.status === 206)) problems.push(`answers ${response.status}`)
  // The answer carries the type the crawler takes
  if (!served.startsWith(type)) problems.push(`answers as ${served || "no type"}`)
  // The answer arrives within the time the crawler waits
  if (crawler.timeout && elapsed > crawler.timeout) problems.push(`answers after ${Math.round(elapsed)} ms`)
  return problems
}

/** Whatever keeps a crawler from taking a picture: its weight and size against the platform's limits. */
function checkPicture(crawler, body) {
  const problems = []
  const { maxBytes = Infinity, minWidth = 0, minHeight = 0, maxAspect = Infinity } = crawler.picture ?? {}
  const size = pngSize(body)
  // The picture weighs less than the platform takes
  if (body.length >= maxBytes) problems.push(`weighs ${body.length} bytes, reaching the ${maxBytes} the platform stops at`)
  // A platform with size limits reads the picture's size from its header, which fits the platform's large card
  if ((minWidth || minHeight || maxAspect !== Infinity) && !size) problems.push("names no PNG size")
  else if (size && (size.width < minWidth || size.height < minHeight || size.width / size.height > maxAspect)) problems.push(`is ${size.width}x${size.height}`)
  return problems
}

/**
 * The robots.txt every crawler reads, as RFC 9309 treats its absence: an unavailable one lets every crawler in, and an
 * unreachable one keeps every crawler out (sections 2.3.1.3 and 2.3.1.4).
 */
async function readRobots(fetch, origin) {
  const response = await fetch(`${origin}/robots.txt`)
  const text = await response.text()
  // Read the rules of a robots.txt the site serves
  if (response.ok) return text
  // Let every crawler in when robots.txt is missing, and keep every crawler out when the host fails to answer
  return response.status < 500 ? "" : "User-agent: *\nDisallow: /\n"
}

/**
 * Whatever keeps each crawler from previewing the pages of a live site: for every page the sitemap lists, fetched as
 * each crawler, its status, type, redirects, robots.txt, the tags within the bytes the crawler reads and the answer's
 * time, and for each picture a page names, the same of its answer and its weight and size against the platform's limits.
 * The sitemap names each page's canonical address, so every page and picture answers directly.
 * Requests run one after another, keeping the site's load at one request at a time.
 * @param {string} origin
 * @param {{ fetch?: (url: string, init?: RequestInit) => Promise<Response>, now?: () => number }} [options]
 */
export async function checkCrawlers(origin, { fetch = globalThis.fetch, now = () => performance.now() } = {}) {
  const client = { fetch, now }
  const robots = await readRobots(fetch, origin)
  const sitemap = await fetch(`${origin}/sitemap.xml`)
  // Every check starts from the pages the sitemap lists
  if (!sitemap.ok) return [`${origin}/sitemap.xml: answers ${sitemap.status}`]
  const pages = [...(await sitemap.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(([, url]) => url)
  const problems = []

  // Fetch every page as each crawler, and each picture once per crawler
  for (const crawler of crawlers) {
    const report = (url, found) => problems.push(...found.map((problem) => `${crawler.name}: ${url}: ${problem}`))
    const disallowed = (url) => crawler.robots.filter((token) => !allows(robots, token, new URL(url).pathname)).map((token) => `robots.txt disallows ${token}`)
    const pictures = new Set()
    // Check each page the sitemap lists
    for (const url of pages) {
      const page = await fetchAs(client, url, crawler.agent, crawler)
      const preview = readPreview(new TextDecoder().decode(page.body))
      const within = crawler.reads ? ` within ${crawler.reads} bytes` : ""
      report(url, [...disallowed(url), ...checkAnswer(crawler, page, "text/html", crawler.range)])
      // Read the preview of a page that answered with one
      if (!page.response.ok) continue
      report(url, missingTags(preview).map((tag) => `serves no ${tag}${within}`))
      // Check each picture the page names, once for each crawler
      for (const picture of preview.pictures.map(({ url: address }) => new URL(address, url).href)) {
        // Skip a picture this crawler has fetched already
        if (pictures.has(picture)) continue
        pictures.add(picture)
        const fetched = await fetchAs(client, picture, crawler.pictureAgent ?? crawler.agent)
        report(picture, [...disallowed(picture), ...checkAnswer(crawler, fetched, "image/"), ...checkPicture(crawler, fetched.body)])
      }
    }
  }
  return problems
}
