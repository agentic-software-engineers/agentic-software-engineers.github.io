import { readFileSync } from "node:fs"

import { chrome, sizes } from "@/lib/screen-layout.mjs"
import { screenGraph } from "@/lib/screen-graph.mjs"

/** A point on the map. */
type Point = { x: number; y: number }

/** The map as scripts/screens-layout.mjs lays it out, the hand layout's places kept and the rest laid out automatically. */
interface Layout {
  nodes: Record<string, Point>
  labels: Record<string, Point>
  routes: Record<string, Point[]>
  areas: MapGroup[]
}

/** A node of the screen map at its place, with the size of what it shows. */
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

/** An answer from one node to the next, with its label at its place. */
export interface MapEdge {
  id: string
  source: string
  target: string
  label: string
  at: { x: number; y: number }
  /** Whether the line leads back to a screen seen before. */
  back: boolean
  /** The corners the line takes from the node it leaves to the node it reaches. */
  route: { x: number; y: number }[]
}

/** A menu group's area on the map, the box around the nodes of the group placed by hand or around those laid out. */
export interface MapGroup {
  group: string
  part: "placed" | "laid out"
  x: number
  y: number
  width: number
  height: number
}

/** The whole o3s menu as one map: every screen and command at its place, the answers between them, and each group's areas. */
export function screenMap() {
  const graph = screenGraph()
  const layout: Layout = JSON.parse(readFileSync(".screens/o3s.json", "utf8"))
  const positions = layout.nodes
  const size = sizes(graph)
  const nodes: MapNode[] = [
    ...Object.entries(graph.screens).map(([id, s]) => ({ id, type: "screen" as const, group: s.group, title: s.title, file: s.file, image: { width: size[id].width - chrome.width, height: size[id].height - chrome.height }, ...positions[id], ...size[id] })),
    ...Object.entries(graph.commands).map(([id, c]) => ({ id, type: "command" as const, group: c.group, lines: c.lines, ...positions[id], ...size[id] })),
  ]
  const edges: MapEdge[] = [
    ...graph.edges.map(([source, target, label]) => ({ id: `${source}->${target}`, source, target, label, back: false })),
    ...graph.returns.map(([source, target, label]) => ({ id: `${source}->${target}`, source, target, label, back: true })),
  ].map((edge) => ({ ...edge, at: layout.labels[edge.id], route: layout.routes[edge.id] }))
  return { nodes, edges, groups: layout.areas }
}
