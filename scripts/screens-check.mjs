/**
 * Holds the hand layout of the screen map to the menu: every screen keeps a file name of its own, and the committed
 * positions, labels and routes show no drift, so each belongs to a node or line the menu still has and none of them
 * clash. A node or line the hand layout leaves out is laid out automatically. It names each id that fails.
 */
import { readFileSync } from "node:fs"
import { screenGraph } from "../lib/screen-graph.mjs"
import { drifts, sizes } from "../lib/screen-layout.mjs"

const graph = screenGraph()
const placed = JSON.parse(readFileSync("content/screens/o3s.json", "utf8"))
const problems = []

const files = Object.entries(graph.screens).map(([id, s]) => [s.file, id])
// Every screen keeps a file name of its own
for (const [file, id] of files) if (files.filter(([f]) => f === file).length > 1) problems.push(`${id} shares its file name ${file} with another screen`)
problems.push(...drifts(graph, sizes(graph), placed))
// Name every problem and fail the build, or confirm the hand layout
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`the hand layout places ${Object.keys(placed.nodes ?? {}).length} nodes and matches the menu`)
