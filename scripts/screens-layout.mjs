/**
 * Lays out the screen map to .screens/o3s.json for the screen map page: the committed hand layout in
 * content/screens/o3s.json keeps its places, and every node, label and line it leaves out is laid out automatically.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { autoLayout } from "../lib/screen-auto-layout.mjs"
import { screenGraph } from "../lib/screen-graph.mjs"
import { sizes } from "../lib/screen-layout.mjs"

const target = ".screens"

const graph = screenGraph()
const placed = JSON.parse(readFileSync("content/screens/o3s.json", "utf8"))
const layout = await autoLayout(graph, sizes(graph), placed)
mkdirSync(target, { recursive: true })
writeFileSync(`${target}/o3s.json`, `${JSON.stringify(layout)}\n`)
const free = Object.keys(layout.nodes).filter((id) => !placed.nodes?.[id])
console.log(`screens: laid out ${free.length} unplaced of ${Object.keys(layout.nodes).length} nodes to ${target}/o3s.json`)
