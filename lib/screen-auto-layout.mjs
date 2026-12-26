/**
 * Lays out the screen map: every node, label and route the hand layout places keeps its place, as in LikeC4's manual
 * layout, and the rest is laid out automatically. ELK's layered algorithm lays the unplaced nodes and the lines between
 * them out below the placed map, a box for each group, and libavoid routes every other line around all nodes, as
 * JointJS routes its links. Both run deterministically, so the same menu and hand layout always give the same map.
 */
import ELK from "elkjs/lib/elk.bundled.js"
import { AvoidLib } from "libavoid-js"
import { edgeId, groupAreas, groupOf, pad, touches } from "./screen-layout.mjs"

/** The room between the placed map and the laid-out nodes below it. */
const gap = 160

/** The size of an answer's label, from its text in the map's monospaced type. */
const labelSize = (text) => ({ width: text.length * 7.5 + 20, height: 24 })

/** A point on whole pixels, as the hand layout keeps them. */
const whole = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) })

/** The entries whose ids pass the test. */
const pick = (entries, keep) => Object.fromEntries(Object.entries(entries).filter(([id]) => keep(id)))

/**
 * The unplaced nodes and the lines between them laid out with ELK's layered algorithm from left to right, each group a
 * box of its own around its nodes, with the options the map has always been drafted with.
 */
async function layered(graph, size, free, lines) {
  const group = groupOf(graph)
  const node = (id) => ({ id, ...size[id] })
  const groups = [...new Set(free.map((id) => group[id]))].filter((g) => g !== "main").sort()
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
      ...free.filter((id) => group[id] === "main").map(node),
      ...groups.map((g) => ({
        id: `group-${g}`,
        layoutOptions: { "elk.padding": `[top=${pad.top},left=${pad.side},bottom=${pad.bottom},right=${pad.side}]` },
        children: free.filter((id) => group[id] === g).map(node),
      })),
    ],
    // A way back is laid out as running forward, so every answer leads right, and its corners are turned round below
    edges: lines.map(({ line, back }) => ({
      id: edgeId(line),
      sources: [back ? line[1] : line[0]],
      targets: [back ? line[0] : line[1]],
      back,
      labels: [{ text: line[2], ...labelSize(line[2]) }],
    })),
  })
  const boxes = layout.children.flatMap((n) => n.children ?? [n])
  const edges = [layout, ...layout.children].flatMap((n) => n.edges ?? [])
  const corners = (e) => [e.sections[0].startPoint, ...(e.sections[0].bendPoints ?? []), e.sections[0].endPoint].map(whole)
  return {
    nodes: Object.fromEntries(boxes.map((n) => [n.id, whole(n)])),
    labels: Object.fromEntries(edges.map((e) => [e.id, whole(e.labels[0])])),
    routes: Object.fromEntries(edges.map((e) => [e.id, e.back ? corners(e).reverse() : corners(e)])),
    areas: layout.children.filter((n) => n.children).map((n) => ({ group: n.id.slice("group-".length), ...whole(n), width: Math.round(n.width), height: Math.round(n.height) })),
  }
}

/**
 * The given lines routed with libavoid in straight steps across and down, around every node. An answer leaves its node
 * on the right and reaches the next on the left, and a way back runs the other way round, as on the placed map. The
 * options follow JointJS's libavoid router, with the map's spacing.
 */
async function avoid(lines, boxes) {
  // Load the router once for every layout
  if (!AvoidLib.avoidLib) await AvoidLib.load()
  const Avoid = AvoidLib.getInstance()
  const router = new Avoid.Router(Avoid.RouterFlag.OrthogonalRouting)
  router.setRoutingParameter(Avoid.RoutingParameter.shapeBufferDistance, 32)
  router.setRoutingParameter(Avoid.RoutingParameter.idealNudgingDistance, 16)
  router.setRoutingOption(Avoid.RoutingOption.nudgeOrthogonalTouchingColinearSegments, false)
  router.setRoutingOption(Avoid.RoutingOption.performUnifyingNudgingPreprocessingStep, true)
  router.setRoutingOption(Avoid.RoutingOption.nudgeSharedPathsWithCommonEndPoint, true)
  router.setRoutingOption(Avoid.RoutingOption.nudgeOrthogonalSegmentsConnectedToShapes, true)
  const [right, left] = [1, 2]
  const shapes = Object.fromEntries(
    Object.entries(boxes).map(([id, box]) => {
      const shape = router.addShape(box)
      // Every line of a side shares its pin, as a pin with a direction serves one line alone until opened up
      for (const [classId, x, directions] of [[right, 1, Avoid.ConnDirFlag.ConnDirRight], [left, 0, Avoid.ConnDirFlag.ConnDirLeft]]) {
        shape.addPin({ classId, x, y: 0.5, directions }).setExclusive(false)
      }
      return [id, shape]
    }),
  )
  const connectors = lines.map(({ line: [source, target], back }) => [
    edgeId([source, target]),
    router.addConnector({ shape: shapes[source], pin: back ? left : right }, { shape: shapes[target], pin: back ? right : left }),
  ])
  router.processTransaction()
  const routes = Object.fromEntries(connectors.map(([id, connector]) => [id, connector.displayRoute().map(whole)]))
  router.delete()
  return routes
}

/** A label above the longest step of its route that runs across, or beside the longest step when none does. */
function labelOn(route, text) {
  const steps = route.slice(0, -1).map((a, i) => [a, route[i + 1]])
  const length = ([a, b]) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
  const across = steps.filter(([a, b]) => a.y === b.y)
  const [a, b] = (across.length ? across : steps).reduce((best, step) => (length(step) > length(best) ? step : best))
  const { width, height } = labelSize(text)
  // Sit above a step across, centred on it, or beside a step down, halfway along
  if (a.y === b.y) return whole({ x: (a.x + b.x) / 2 - width / 2, y: a.y - height - 4 })
  return whole({ x: a.x + 8, y: (a.y + b.y) / 2 - height / 2 })
}

/**
 * The whole map: every node's position, every line's label and route, and the area of each group's placed and
 * laid-out part.
 * @param {{ screens: Record<string, { group: string }>, commands: Record<string, { group: string }>, edges: [string, string, string][], returns: [string, string, string][] }} graph
 * @param {Record<string, { width: number, height: number }>} size
 * @param {{ nodes?: Record<string, { x: number, y: number }>, labels?: Record<string, { x: number, y: number }>, routes?: Record<string, { x: number, y: number }[]> }} placed
 *   The hand layout, whose entries the menu still has keep their place.
 * @returns {Promise<{ nodes: Record<string, { x: number, y: number }>, labels: Record<string, { x: number, y: number }>, routes: Record<string, { x: number, y: number }[]>, areas: { group: string, part: "placed" | "laid out", x: number, y: number, width: number, height: number }[] }>}
 */
export async function autoLayout(graph, size, placed) {
  const lines = [...graph.edges.map((line) => ({ line, back: false })), ...graph.returns.map((line) => ({ line, back: true }))]
  const ids = Object.keys(size)
  const kept = pick(placed.nodes ?? {}, (id) => !!size[id])
  const box = (nodes, id) => ({ ...nodes[id], ...size[id] })
  const fits = (route, [source, target]) => route?.length >= 2 && touches(route[0], box(kept, source)) && touches(route.at(-1), box(kept, target))
  const routed = pick(placed.routes ?? {}, (id) => lines.some(({ line }) => edgeId(line) === id && fits(placed.routes[id], line)))
  const labels = pick(placed.labels ?? {}, (id) => lines.some(({ line }) => edgeId(line) === id))
  const areas = groupAreas(graph, kept, size, routed).map((area) => ({ ...area, part: "placed" }))

  const free = ids.filter((id) => !kept[id])
  const inner = lines.filter(({ line }) => free.includes(line[0]) && free.includes(line[1]))
  // Lay out the unplaced nodes once the hand layout leaves any out
  const block = free.length ? await layered(graph, size, free, inner) : { nodes: {}, labels: {}, routes: {}, areas: [] }
  const above = [
    ...Object.keys(kept).map((id) => box(kept, id)),
    ...areas,
    ...Object.values(routed).flat().map((p) => ({ ...p, width: 0, height: 0 })),
    ...Object.entries(labels).map(([id, p]) => ({ ...p, ...labelSize(lines.find(({ line }) => edgeId(line) === id).line[2]) })),
  ]
  const below = [...Object.keys(block.nodes).map((id) => box(block.nodes, id)), ...block.areas]
  // Move the laid-out nodes below the placed map, in line with its group areas, or keep them where ELK put them
  const shift = above.length && below.length
    ? {
        x: Math.min(...(areas.length ? areas : above).map((b) => b.x)) - Math.min(...below.map((b) => b.x)),
        y: Math.max(...above.map((b) => b.y + b.height)) + gap - Math.min(...below.map((b) => b.y)),
      }
    : { x: 0, y: 0 }
  const moved = (p) => ({ x: p.x + shift.x, y: p.y + shift.y })

  const nodes = { ...kept, ...Object.fromEntries(Object.entries(block.nodes).map(([id, p]) => [id, moved(p)])) }
  const laid = Object.fromEntries(Object.entries(block.routes).map(([id, route]) => [id, route.map(moved)]))
  const rest = lines.filter(({ line }) => !routed[edgeId(line)] && !laid[edgeId(line)])
  // Route the lines that neither the hand layout nor ELK routes
  const avoided = rest.length ? await avoid(rest, Object.fromEntries(ids.map((id) => [id, box(nodes, id)]))) : {}
  const routes = Object.fromEntries(
    lines.map(({ line }) => edgeId(line)).map((id) => [id, routed[id] ?? laid[id] ?? avoided[id]]),
  )
  // Take a line's label from the hand layout, then from ELK, and else set it along its route
  const label = (line) => labels[edgeId(line)] ?? (block.labels[edgeId(line)] ? moved(block.labels[edgeId(line)]) : labelOn(routes[edgeId(line)], line[2]))
  return {
    nodes: Object.fromEntries(ids.map((id) => [id, nodes[id]])),
    labels: Object.fromEntries(lines.map(({ line }) => [edgeId(line), label(line)])),
    routes,
    areas: [...areas, ...block.areas.map((area) => ({ ...area, ...moved(area), part: "laid out" }))],
  }
}
