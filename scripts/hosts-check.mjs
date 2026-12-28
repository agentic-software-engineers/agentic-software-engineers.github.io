/**
 * Holds the built site in out/ to the limits of every host it publishes to, and fails the build on whatever a host
 * would refuse to serve. The build runs it once next build has written out/.
 */
import { readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { checkHosts, hosts } from "../lib/hosts.mjs"

const root = "out"
const files = readdirSync(root, { recursive: true })
  .map((name) => join(root, name))
  .filter((path) => statSync(path).isFile())
  .map((path) => ({ path: relative(root, path), size: statSync(path).size }))
const problems = checkHosts(files)

// Name every problem and fail, or confirm every host in one line
if (problems.length) {
  console.error(`${problems.length} problems keep a host from serving the site:\n${problems.join("\n")}`)
  process.exit(1)
}
console.log(`hosts: the ${files.length} files of the site fit ${hosts.map(({ name }) => name).join(", ")}`)
