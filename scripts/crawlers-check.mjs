/**
 * Fetches every page the live site's sitemap lists and each picture it previews as every crawler that draws link
 * previews, and fails on whatever keeps one of them from drawing its card. Run it with the site's origin, as in
 * node scripts/crawlers-check.mjs https://agentic-software-engineers.com
 */
import { checkCrawlers, crawlers } from "../lib/crawlers.mjs"

const origin = new URL(process.argv[2]).origin
const problems = await checkCrawlers(origin)

// Name every problem and fail, or confirm every crawler in one line
if (problems.length) {
  console.error(`${problems.length} problems keep crawlers from previewing ${origin}:\n${problems.join("\n")}`)
  process.exit(1)
}
console.log(`${crawlers.length} crawlers preview every page of ${origin}`)
