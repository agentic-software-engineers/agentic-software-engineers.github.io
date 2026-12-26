/** The geometry of the screen map, shared by the page, the layout and the check, so all three see the same boxes. */
import { readFileSync } from "node:fs"

/** The room the window takes around every screen: its bar above and its one-pixel border on each side. */
export const chrome = { width: 2, height: 30 }

/** The room a group's area keeps around its nodes, with space for its name at the top. */
export const pad = { top: 112, side: 48, bottom: 48 }

/**
 * The size of every node: a screen as large as its rendering plus the window around it, a command as wide as its longest line and one row high per line.
 * @returns {Record<string, { width: number, height: number }>}
 */
export function sizes(graph) {
  /** @type {Record<string, { width: number, height: number }>} */
  const out = {}
  // Size each screen by its drawing
  for (const [id, { file }] of Object.entries(graph.screens)) {
    const svg = readFileSync(`public/screens/o3s/${file}.dark.svg`, "utf8").match(/width="(\d+)" height="(\d+)"/)
    out[id] = { width: Number(svg[1]) + chrome.width, height: Number(svg[2]) + chrome.height }
  }
  // Size each command by its lines
  for (const [id, { lines }] of Object.entries(graph.commands)) out[id] = { width: Math.max(...lines.map((l) => l.length)) * 8 + 32, height: lines.length * 20 + 20 }
  return out
}

/** The group each node belongs to. */
export function groupOf(graph) {
  return Object.fromEntries([...Object.entries(graph.screens), ...Object.entries(graph.commands)].map(([id, n]) => [id, n.group]))
}

/** Every edge's id, from where it starts and where it leads. */
export const edgeId = ([source, target]) => `${source}->${target}`

/** Whether two boxes share any room. */
export const meets = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** Whether a point lies on the border of a box. */
export function touches(point, box) {
  const inside = box && point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height
  return !!inside && (point.x === box.x || point.x === box.x + box.width || point.y === box.y || point.y === box.y + box.height)
}

/** Whether the straight step from one corner to the next runs through a box. */
export function crosses(a, b, box) {
  const [left, right, top, bottom] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)]
  return left < box.x + box.width && right > box.x && top < box.y + box.height && bottom > box.y
}

/**
 * Each group's area around its placed nodes and the lines between them, in name order, for every group with a placed
 * node. The first screen's group frames the map and has none.
 * @returns {{ group: string, x: number, y: number, width: number, height: number }[]}
 */
export function groupAreas(graph, positions, size, routes = {}) {
  const group = groupOf(graph)
  const lines = [...graph.edges, ...graph.returns].filter(([s, t]) => group[s] === group[t])
  const members = (id) => Object.keys(group).filter((n) => group[n] === id && positions[n])
  return [...new Set(Object.values(group))]
    .filter((g) => g !== "main" && members(g).length)
    .sort()
    .map((id) => {
      const inside = members(id)
      const corners = lines.filter(([s]) => group[s] === id).flatMap((e) => routes[edgeId(e)] ?? [])
      const x = Math.min(...inside.map((n) => positions[n].x), ...corners.map((p) => p.x)) - pad.side
      const y = Math.min(...inside.map((n) => positions[n].y), ...corners.map((p) => p.y)) - pad.top
      const right = Math.max(...inside.map((n) => positions[n].x + size[n].width), ...corners.map((p) => p.x)) + pad.side
      const bottom = Math.max(...inside.map((n) => positions[n].y + size[n].height), ...corners.map((p) => p.y)) + pad.bottom
      return { group: id, x, y, width: right - x, height: bottom - y }
    })
}

/**
 * Where a map's geometry clashes: a route that leaves or reaches its nodes off their border, runs aslant or crosses
 * another node, and nodes or group areas that overlap.
 * @param {{ nodes: Record<string, { x: number, y: number }>, routes: Record<string, { x: number, y: number }[]>, areas: { group: string, x: number, y: number, width: number, height: number }[] }} map
 *   The positions, the routes and the group areas to hold, each of them for some of the menu or all of it.
 * @returns {string[]} One sentence for each clash, naming its ids.
 */
export function clashes(graph, size, { nodes, routes, areas }) {
  const problems = []
  const box = (id) => (nodes[id] && size[id] ? { ...nodes[id], ...size[id] } : undefined)
  const boxes = Object.keys(size).filter((id) => nodes[id]).map((id) => ({ id, ...box(id) }))
  // Hold each routed line to its nodes, in straight steps across and down, clear of every other node
  for (const [source, target] of [...graph.edges, ...graph.returns].filter((line) => routes[edgeId(line)])) {
    const id = edgeId([source, target])
    const route = routes[id]
    // The route starts on the node the line leaves and ends on the node it reaches
    if (route.length < 2 || !touches(route[0], box(source)) || !touches(route.at(-1), box(target))) problems.push(`the line ${id} starts or ends off its nodes`)
    // Walk each step between two corners
    for (const [i, a] of route.slice(0, -1).entries()) {
      const b = route[i + 1]
      // Each step runs straight across or straight down
      if (a.x !== b.x && a.y !== b.y) problems.push(`the line ${id} runs aslant after corner ${i}`)
      // Each step keeps clear of every other node
      for (const other of boxes) if (other.id !== source && other.id !== target && crosses(a, b, other)) problems.push(`the line ${id} crosses ${other.id}`)
    }
  }
  // Compare each node with every node after it
  for (const [i, a] of boxes.entries()) {
    // Two nodes keep apart
    for (const b of boxes.slice(i + 1)) if (meets(a, b)) problems.push(`${a.id} overlaps ${b.id}`)
  }
  const group = groupOf(graph)
  // Compare each area with the areas after it and with the nodes outside it
  for (const [i, a] of areas.entries()) {
    // Two areas keep apart
    for (const b of areas.slice(i + 1)) if (meets(a, b)) problems.push(`the ${a.group} area overlaps the ${b.group} area`)
    // An area holds only its own group's nodes
    for (const n of boxes) if (group[n.id] !== a.group && meets(a, n)) problems.push(`${n.id} lies in the ${a.group} area`)
  }
  return problems
}

/**
 * Where a hand layout no longer matches the menu: a position, label or route of a node or line the menu no longer
 * has, a label or route of a line with an unplaced end, and every clash between the placed nodes, routes and group areas. A node or line the hand layout leaves out is
 * no drift, as the layout places it.
 * @param {{ nodes?: Record<string, { x: number, y: number }>, labels?: Record<string, unknown>, routes?: Record<string, { x: number, y: number }[]> }} placed
 * @returns {string[]} One sentence for each drift, naming its id.
 */
export function drifts(graph, size, placed) {
  const { nodes = {}, labels = {}, routes = {} } = placed
  const problems = []
  const edges = [...graph.edges, ...graph.returns].map(edgeId)
  // Every position belongs to a node of the menu
  for (const id of Object.keys(nodes)) if (!size[id]) problems.push(`${id} is placed but the menu no longer has it`)
  // Every label position belongs to a line of the menu
  for (const id of Object.keys(labels)) if (!edges.includes(id)) problems.push(`the label ${id} is placed but the menu no longer has that answer`)
  // Every route belongs to a line of the menu
  for (const id of Object.keys(routes)) if (!edges.includes(id)) problems.push(`the route ${id} is placed but the menu no longer has that line`)
  const kept = Object.fromEntries(Object.entries(nodes).filter(([id]) => size[id]))
  // Every placed label belongs to a line whose two ends are placed, as a route does
  for (const [source, target] of [...graph.edges, ...graph.returns]) {
    const id = edgeId([source, target])
    // A label stays with a line between two placed nodes
    if (labels[id] && (!kept[source] || !kept[target])) problems.push(`the label ${id} belongs to a line with an unplaced end`)
  }
  return [...problems, ...clashes(graph, size, { nodes: kept, routes, areas: groupAreas(graph, kept, size, routes) })]
}
