// Checks search and video playback of one Pages deployment in each engine.
import { chromium, firefox, webkit } from "playwright"
import { createHash } from "node:crypto"

const preview = process.argv[2]
const nf = await fetch(`${preview}/nope`)
console.log(`404 status ${nf.status} sha256 ${createHash("sha256").update(await nf.text()).digest("hex")}`)
const f404 = await fetch(`${preview}/404`)
console.log(`/404 status ${f404.status} sha256 ${createHash("sha256").update(await f404.text()).digest("hex")}`)
for (const [name, type] of [["chromium", chromium], ["firefox", firefox], ["webkit", webkit]]) {
  const browser = await type.launch()
  const page = await browser.newPage()
  const media = []
  page.on("response", (r) => { if (r.url().endsWith(".mp4")) media.push(`${r.status()} ${r.request().headers().range ?? "no range"}`) })
  await page.goto(`${preview}/docs/taperec`, { waitUntil: "load" })
  await page.waitForTimeout(5000)
  const v = await page.evaluate(() => { const v = document.querySelector("video"); return v && { t: v.currentTime, paused: v.paused, ready: v.readyState, err: v.error?.code ?? null, msg: v.error?.message ?? null } })
  console.log(`${name} video: ${JSON.stringify(v)} responses: ${media.join(", ")}`)
  await page.goto(`${preview}/docs`, { waitUntil: "networkidle" })
  await page.getByRole("button", { name: /search/i }).first().click()
  const input = page.getByRole("dialog").locator("input").first()
  await input.waitFor({ timeout: 15000 })
  await input.fill("taperec")
  await page.waitForTimeout(3000)
  const hits = (await page.getByRole("dialog").locator("[role=option], a").allTextContents()).map((s) => s.trim()).filter(Boolean)
  console.log(`${name} search "taperec": ${hits.length} results, first: ${hits.slice(0, 3).join(" | ")}`)
  if (hits.length) {
    await page.getByRole("dialog").locator("[role=option], a").first().click()
    await page.waitForLoadState("load")
    console.log(`${name} search opens ${new URL(page.url()).pathname}`)
  }
  await browser.close()
}
