/**
 * Drafts positions for the screen map once, for someone to place by hand and commit: with no positions file it lays
 * the whole graph out with ELK, and with one it adds only the nodes and labels still missing, each beside the screen
 * that leads to it. It never runs in the build.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import ELK from "elkjs/lib/elk.bundled.js"
import { screenGraph } from "../lib/screen-graph.mjs"
import { edgeId, groupOf, pad, sizes } from "../lib/screen-layout.mjs"

const file = "content/screens/o3s.json"
const graph = screenGraph()
const size = sizes(graph)
const snap = (n) => Math.round(n / 16) * 16
const placed = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null

// Draft the whole map when nothing is placed yet
if (!placed) {
  // Each group is a box of its own around its screens, so the drafted areas keep apart
  const group = groupOf(graph)
  const node = (id) => ({ id, ...size[id] })
  // Every node in the order the menu reaches it from the first screen, the order ELK keeps
  const order = ["main"]
  // Walk the answers outward from the first screen
  for (const id of order) for (const [s, t] of graph.edges) if (s === id && !order.includes(t)) order.push(t)
  const ranked = Object.keys(size).sort((a, b) => order.indexOf(a) - order.indexOf(b))
  const groups = [...new Set(Object.values(group))].filter((g) => g !== "main").sort()
  const layout = await new ELK().layout({
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": "RIGHT",
      "elk.hierarchyHandling": "INCLUDE_CHILDREN",
      "elk.json.shapeCoords": "ROOT",
      "elk.json.edgeCoords": "ROOT",
      "elk.layered.spacing.nodeNodeBetweenLayers": "160",
      "elk.spacing.nodeNode": "64",
      "elk.edgeLabels.placement": "CENTER",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.layered.spacing.edgeEdgeBetweenLayers": "16",
      "elk.layered.spacing.edgeNodeBetweenLayers": "32",
    },
    children: [
      ...ranked.filter((id) => group[id] === "main").map(node),
      ...groups.map((g) => ({
        id: `group-${g}`,
        layoutOptions: { "elk.padding": `[top=${pad.top},left=${pad.side},bottom=${pad.bottom},right=${pad.side}]` },
        children: ranked.filter((id) => group[id] === g).map(node),
      })),
    ],
    // Every answer and every way back, so the lines keep clear of the screens and of each other. A way back is laid
    // out as running forward, so every answer leads right, and its corners are turned round below.
    edges: [...graph.edges.map((e) => [e, false]), ...graph.returns.map((e) => [e, true])].map(([e, back]) => ({
      id: edgeId(e),
      sources: [back ? e[1] : e[0]],
      targets: [back ? e[0] : e[1]],
      back,
      labels: [{ text: e[2], width: e[2].length * 7.5 + 20, height: 24 }],
    })),
  })
  const flat = layout.children.flatMap((n) => n.children ?? [n])
  const edges = [layout, ...layout.children].flatMap((n) => n.edges ?? [])
  const point = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) })
  const nodes = Object.fromEntries(flat.map((n) => [n.id, point(n)]))
  const labels = Object.fromEntries(edges.map((e) => [e.id, point(e.labels[0])]))
  const corners = (e) => [e.sections[0].startPoint, ...(e.sections[0].bendPoints ?? []), e.sections[0].endPoint].map(point)
  const routes = Object.fromEntries(edges.map((e) => [e.id, e.back ? corners(e).reverse() : corners(e)]))
  writeFileSync(file, `${JSON.stringify({ nodes, labels, routes }, null, 1)}\n`)
  console.log("drafted", Object.keys(nodes).length, "nodes")
} else {
  // Add what is missing beside the screen that leads to it, keeping every placed position
  for (const [source, target] of graph.edges) {
    // Place a node beside the screen that leads to it, once that screen has a place
    if (!placed.nodes[target] && placed.nodes[source]) placed.nodes[target] = { x: placed.nodes[source].x + size[source].width + 160, y: placed.nodes[source].y }
  }
  // Add each missing answer's label between its two nodes
  for (const e of graph.edges) {
    const [s, t] = [placed.nodes[e[0]], placed.nodes[e[1]]]
    // Place the label once both nodes have a place
    if (!placed.labels[edgeId(e)] && s && t) placed.labels[edgeId(e)] = { x: snap((s.x + size[e[0]].width + t.x) / 2), y: snap(t.y) }
  }
  // Draft each missing line below both nodes, one lane apart from the others, for someone to route clear by hand
  placed.routes ??= {}
  // Draft each missing route
  for (const [i, e] of [...graph.edges, ...graph.returns].entries()) {
    const [s, t] = [placed.nodes[e[0]], placed.nodes[e[1]]]
    // Keep placed routes and wait for both nodes to have a place
    if (placed.routes[edgeId(e)] || !s || !t) continue
    const [sx, tx] = [s.x + snap(size[e[0]].width / 2), t.x + snap(size[e[1]].width / 2) + (e[0] === e[1] ? 32 : 0)]
    const lane = Math.max(s.y + size[e[0]].height, t.y + size[e[1]].height) + 32 + (i % 8) * 16
    placed.routes[edgeId(e)] = [{ x: sx, y: s.y + size[e[0]].height }, { x: sx, y: lane }, { x: tx, y: lane }, { x: tx, y: t.y + size[e[1]].height }]
    placed.labels[edgeId(e)] ??= { x: sx + 8, y: lane - 28 }
  }
  writeFileSync(file, `${JSON.stringify(placed, null, 1)}\n`)
  console.log("kept the placed positions, added the missing ones")
}
