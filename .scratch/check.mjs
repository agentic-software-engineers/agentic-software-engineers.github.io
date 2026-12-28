// Checks one Pages deployment: sitemap pages, routes, 404, og images, video ranges, search and video playback.
import { chromium, firefox, webkit } from "playwright"

const preview = process.argv[2]
const production = "https://agentic-software-engineers.com"
const out = []
const log = (s) => { out.push(s); console.log(s) }

const head = async (url, init = {}) => {
  const r = await fetch(url, { redirect: "manual", ...init })
  return { status: r.status, location: r.headers.get("location") ?? "", type: r.headers.get("content-type") ?? "", robots: r.headers.get("x-robots-tag") ?? "", length: r.headers.get("content-length") ?? "", range: r.headers.get("content-range") ?? "", body: r }
}

const sitemap = await (await fetch(`${preview}/sitemap.xml`)).text()
const pages = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(([, u]) => u.replace(production, "") || "/")
log(`## sitemap: ${pages.length} pages`)
let bad = 0
const ogs = new Set()
for (const p of pages) {
  const r = await fetch(preview + p, { redirect: "manual" })
  const html = await r.text()
  if (r.status !== 200) { bad++; log(`NOT 200 ${r.status} ${p} -> ${r.headers.get("location")}`) }
  for (const [, u] of html.matchAll(/property="og:image" content="([^"]+)"/g)) ogs.add(u.replace(production, ""))
}
log(`sitemap pages not 200: ${bad}`)
log(`## og images: ${ogs.size}`)
for (const o of ogs) { const r = await head(preview + o); if (r.status !== 200 || !r.type.startsWith("image/png")) log(`OG BAD ${r.status} ${r.type} ${o}`) }
log("og images checked")

log("## routes: path | preview | production")
const deep = pages.filter((p) => p.split("/").length > 4 && p.startsWith("/docs/"))[0]
const routes = ["/", "/index", "/index.html", "/blog", "/blog/", "/blog.html", "/blog/index.html", pages.find((p) => /^\/blog\/./.test(p)), pages.find((p) => /^\/blog\/./.test(p)) + "/", pages.find((p) => /^\/blog\/./.test(p)) + ".html",
  "/docs", "/docs/", "/docs.html", "/docs/o3s", "/docs/o3s/", "/docs/o3s.html", "/docs/o3s/index.html", deep, deep + "/", deep + ".html",
  "/privacy", "/privacy/", "/privacy.html", "/nope", "/nope/", "/docs/nope", "/404", "/404.html", "/sitemap.xml", "/robots.txt", "/api/search", "/llms.txt", "/manifest.webmanifest"]
for (const p of routes) {
  const a = await head(preview + p), b = await head(production + p)
  const f = (r) => `${r.status}${r.location ? " -> " + r.location.replace(preview, "").replace(production, "") : ""}`
  log(`${p} | ${f(a)} | ${f(b)}`)
}
const nf = await fetch(`${preview}/nope`)
log(`## 404 body: status ${nf.status}, title ${(await nf.text()).match(/<title>([^<]*)/)?.[1]}`)
const idx = await head(`${preview}/`)
log(`## headers on preview /: x-robots-tag=${idx.robots} type=${idx.type}`)

log("## video range")
const html = await (await fetch(`${preview}/docs/taperec`)).text()
const video = html.match(/<video[^>]*src="([^"]+)"/)?.[1]
log(`video src ${video}`)
for (const site of [preview, production]) {
  const r = await head(site + video, { headers: { range: "bytes=0-1" } })
  log(`${site === preview ? "preview" : "production"} range bytes=0-1: ${r.status} ${r.type} content-range=${r.range} length=${r.length}`)
}

log("## browsers")
for (const [name, type] of [["chromium", chromium], ["firefox", firefox], ["webkit", webkit]]) {
  const browser = await type.launch()
  const page = await browser.newPage()
  await page.goto(`${preview}/docs/taperec`, { waitUntil: "load" })
  await page.waitForTimeout(4000)
  const v = await page.evaluate(() => { const v = document.querySelector("video"); return v && { t: v.currentTime, paused: v.paused, ready: v.readyState, err: v.error?.code ?? null, w: v.videoWidth } })
  log(`${name} video: ${JSON.stringify(v)}`)
  await page.goto(`${preview}/docs`, { waitUntil: "load" })
  await page.keyboard.press(name === "webkit" ? "Meta+K" : "Control+K")
  const input = page.getByRole("dialog").getByRole("textbox").or(page.getByRole("dialog").getByRole("combobox")).first()
  await input.waitFor({ timeout: 15000 }).catch(() => {})
  await input.fill("tape").catch((e) => log(`${name} search input: ${e.message.split("\n")[0]}`))
  await page.waitForTimeout(3000)
  const hits = await page.getByRole("dialog").locator("a, [role=option]").allTextContents().catch(() => [])
  log(`${name} search "tape": ${hits.length} results, first: ${hits.slice(0, 3).join(" | ")}`)
  await browser.close()
}
