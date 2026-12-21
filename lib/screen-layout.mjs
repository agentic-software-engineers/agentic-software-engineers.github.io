/** The geometry of the screen map, shared by the page, the draft and the check, so all three see the same boxes. */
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

/**
 * Each group's area around its placed nodes and the lines between them, in name order. The first screen's group frames
 * the map and has none.
 * @returns {{ id: string, x: number, y: number, width: number, height: number }[]}
 */
export function groupAreas(graph, positions, size, routes = {}) {
  const group = groupOf(graph)
  const lines = [...graph.edges, ...graph.returns].filter(([s, t]) => group[s] === group[t])
  return [...new Set(Object.values(group))]
    .filter((g) => g !== "main")
    .sort()
    .map((id) => {
      const inside = Object.keys(group).filter((n) => group[n] === id && positions[n])
      const corners = lines.filter(([s]) => group[s] === id).flatMap((e) => routes[edgeId(e)] ?? [])
      const x = Math.min(...inside.map((n) => positions[n].x), ...corners.map((p) => p.x)) - pad.side
      const y = Math.min(...inside.map((n) => positions[n].y), ...corners.map((p) => p.y)) - pad.top
      const right = Math.max(...inside.map((n) => positions[n].x + size[n].width), ...corners.map((p) => p.x)) + pad.side
      const bottom = Math.max(...inside.map((n) => positions[n].y + size[n].height), ...corners.map((p) => p.y)) + pad.bottom
      return { id, x, y, width: right - x, height: bottom - y }
    })
}
