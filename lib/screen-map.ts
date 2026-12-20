import { chrome, groupAreas, sizes } from "@/lib/screen-layout.mjs"
import { screenGraph } from "@/lib/screen-graph.mjs"
import placed from "@/content/screens/o3s.json"

/** A node of the screen map at the place someone gave it, with the size of what it shows. */
export interface MapNode {
  id: string
  type: "screen" | "command"
  group: string
  x: number
  y: number
  width: number
  height: number
  title?: string
  file?: string
  /** The size of a screen's image inside its window. */
  image?: { width: number; height: number }
  lines?: string[]
}

/** An answer from one node to the next, with its label where someone placed it. */
export interface MapEdge {
  id: string
  source: string
  target: string
  label: string
  at: { x: number; y: number }
  /** Whether the line leads back to a screen seen before. */
  back: boolean
  /** The corners the line takes, placed by hand from the node it leaves to the node it reaches. */
  route: { x: number; y: number }[]
}

/** A menu group's area on the map, the box around its placed nodes. */
export interface MapGroup {
  id: string
  x: number
  y: number
  width: number
  height: number
}

/** The whole o3s menu as one map: every screen and command where it was placed, the answers between them, and each group's area. */
export function screenMap() {
  const graph = screenGraph()
  const positions = placed.nodes as Record<string, { x: number; y: number }>
  const size = sizes(graph)
  const nodes: MapNode[] = [
    ...Object.entries(graph.screens).map(([id, s]) => ({ id, type: "screen" as const, group: s.group, title: s.title, file: s.file, image: { width: size[id].width - chrome.width, height: size[id].height - chrome.height }, ...positions[id], ...size[id] })),
    ...Object.entries(graph.commands).map(([id, c]) => ({ id, type: "command" as const, group: c.group, lines: c.lines, ...positions[id], ...size[id] })),
  ]
  const labels = placed.labels as Record<string, { x: number; y: number }>
  const routes = placed.routes as Record<string, { x: number; y: number }[]>
  const edges: MapEdge[] = [
    ...graph.edges.map(([source, target, label]) => ({ id: `${source}->${target}`, source, target, label, back: false })),
    ...graph.returns.map(([source, target, label]) => ({ id: `${source}->${target}`, source, target, label, back: true })),
  ].map((edge) => ({ ...edge, at: labels[edge.id], route: routes[edge.id] }))
  const groups: MapGroup[] = groupAreas(graph, positions, size, routes)
  return { nodes, edges, groups }
}
