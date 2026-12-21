/**
 * Holds the screen map to its placed positions: every screen and command of the menu has a position, every answer's
 * label and line has one, no line crosses a node, nothing placed is gone from the menu, and no two nodes or group areas overlap. It names each id that fails.
 */
import { readFileSync } from "node:fs"
import { screenGraph } from "../lib/screen-graph.mjs"
import { edgeId, groupAreas, groupOf, sizes } from "../lib/screen-layout.mjs"

const graph = screenGraph()
const placed = JSON.parse(readFileSync("content/screens/o3s.json", "utf8"))
const size = sizes(graph)
const problems = []
const ids = Object.keys(size)
const edges = [...graph.edges, ...graph.returns].map(edgeId)

const files = Object.entries(graph.screens).map(([id, s]) => [s.file, id])
// Every screen keeps a file name of its own
for (const [file, id] of files) if (files.filter(([f]) => f === file).length > 1) problems.push(`${id} shares its file name ${file} with another screen`)
// Every node has a position
for (const id of ids) if (!placed.nodes[id]) problems.push(`${id} has no position`)
// Every position belongs to a node of the menu
for (const id of Object.keys(placed.nodes)) if (!size[id]) problems.push(`${id} is placed but the menu no longer has it`)
// Every line has a label position
for (const id of edges) if (!placed.labels[id]) problems.push(`the answer ${id} has no label position`)
// Every label position belongs to a line of the menu
for (const id of Object.keys(placed.labels)) if (!edges.includes(id)) problems.push(`the label ${id} is placed but the menu no longer has that answer`)
// Every answer and way back runs along its placed corners, from the node it leaves to the node it reaches, in straight
// steps across and down, clear of every other node
const touches = (point, id) => {
  const [n, s] = [placed.nodes[id], size[id]]
  const inside = n && point.x >= n.x && point.x <= n.x + s.width && point.y >= n.y && point.y <= n.y + s.height
  return inside && (point.x === n.x || point.x === n.x + s.width || point.y === n.y || point.y === n.y + s.height)
}
const crosses = (a, b, id) => {
  const [n, s] = [placed.nodes[id], size[id]]
  const [left, right, top, bottom] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)]
  return left < n.x + s.width && right > n.x && top < n.y + s.height && bottom > n.y
}
// Hold each line to its route
for (const [source, target] of [...graph.edges, ...graph.returns]) {
  const id = edgeId([source, target])
  const route = placed.routes?.[id]
  // A line needs a route of at least two corners to be checked further
  if (!route || route.length < 2) {
    problems.push(`the line ${id} has no route`)
    continue
  }
  // The route starts on the node the line leaves and ends on the node it reaches
  if (!touches(route[0], source) || !touches(route.at(-1), target)) problems.push(`the line ${id} starts or ends off its nodes`)
  // Walk each step between two corners
  for (const [i, a] of route.slice(0, -1).entries()) {
    const b = route[i + 1]
    // Each step runs straight across or straight down
    if (a.x !== b.x && a.y !== b.y) problems.push(`the line ${id} runs aslant after corner ${i}`)
    // Each step keeps clear of every other node
    for (const other of ids) if (other !== source && other !== target && placed.nodes[other] && crosses(a, b, other)) problems.push(`the line ${id} crosses ${other}`)
  }
}
// Every route belongs to a line of the menu
for (const id of Object.keys(placed.routes ?? {})) if (!edges.includes(id)) problems.push(`the route ${id} is placed but the menu no longer has that line`)
// Every pair of placed nodes keeps apart
const meets = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
const boxes = ids.filter((id) => placed.nodes[id]).map((id) => ({ id, ...placed.nodes[id], ...size[id] }))
// Compare each node with every node after it
for (const [i, a] of boxes.entries()) {
  // Look at each later node once
  for (const b of boxes.slice(i + 1)) {
    // Two nodes keep apart
    if (meets(a, b)) problems.push(`${a.id} overlaps ${b.id}`)
  }
}
// Every group's area keeps apart from the other areas and from every node outside it
const group = groupOf(graph)
const areas = groupAreas(graph, placed.nodes, size, placed.routes)
// Compare each area with the areas after it and with the nodes outside it
for (const [i, a] of areas.entries()) {
  // Two areas keep apart
  for (const b of areas.slice(i + 1)) if (meets(a, b)) problems.push(`the ${a.id} area overlaps the ${b.id} area`)
  // An area holds only its own group's nodes
  for (const n of boxes) if (group[n.id] !== a.id && meets(a, n)) problems.push(`${n.id} lies in the ${a.id} area`)
}
// Name every problem and fail the build, or confirm the whole map
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`every one of ${ids.length} nodes and ${edges.length} labels is placed, each line routed`)
