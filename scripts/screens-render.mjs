/**
 * Draws every screen of the map from what o3s publishes in docs/screens.json, as the terminal shows it, bare and trimmed to its rows, in
 * dark and light, to public/screens/o3s/<file>.<mode>.svg for the screen map.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { document, frame, read, trim } from "@agentic-software-engineers/elements/terminal"
import { screenGraph } from "../lib/screen-graph.mjs"

const source = ".products/o3s/docs/screens.json"
const target = "public/screens/o3s"

mkdirSync(target, { recursive: true })
const screens = JSON.parse(readFileSync(source, "utf8"))
const { screens: map } = screenGraph()
// Draw each screen of the map
for (const [id, { file }] of Object.entries(map)) {
  // Require a recorded screen for every screen of the map
  if (!screens[id]) throw new Error(`screens: o3s keeps no screen for ${id}`)
  const screen = trim(await read(screens[id], { cols: 80, rows: screens[id].split("\n").length + 1 }))
  // Draw it once for each theme
  for (const mode of ["dark", "light"]) writeFileSync(`${target}/${file}.${mode}.svg`, document(frame(screen, mode, "bare")))
}
console.log(`screens: drew ${Object.keys(map).length} screens to ${target}`)
