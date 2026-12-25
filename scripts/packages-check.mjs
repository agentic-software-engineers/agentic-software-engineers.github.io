/**
 * Holds the canvases to one copy of @xyflow/react, the one the architecture diagram brings, so both canvases and the
 * controls they share read one flow. It names each copy the lockfile installs.
 */
import { readFileSync } from "node:fs"

const packages = JSON.parse(readFileSync("package-lock.json", "utf8")).packages
const copies = Object.entries(packages)
  .filter(([path]) => /(^|\/)node_modules\/@xyflow\/react$/.test(path))
  .map(([path, { version }]) => `${path} ${version}`)

// Name every copy and fail the build, or confirm the one copy
if (copies.length !== 1) {
  console.error(`the canvases need one copy of @xyflow/react, the lockfile installs ${copies.length}:\n${copies.join("\n")}`)
  process.exit(1)
}
console.log(`the canvases share one copy of @xyflow/react, ${copies[0]}`)
