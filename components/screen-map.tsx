"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import {
  BaseEdge,
  type Edge,
  type EdgeProps,
  EdgeLabelRenderer,
  getNodesBounds,
  Handle,
  MarkerType,
  type Node,
  type NodeProps,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useStore,
} from "@xyflow/react"
import { X } from "lucide-react"
import { Window } from "@agentic-software-engineers/elements/components"
import { CopyIcon, IssueIcon, SaveIcon } from "@/components/screen-icons"
import { CanvasBar, clearance as bar, Ground, room as free, Zoom } from "@/components/canvas-controls"

import { floor } from "@/lib/canvas"
import type { MapGroup, MapNode, screenMap } from "@/lib/screen-map"

type ScreenMapData = ReturnType<typeof screenMap>
type ScreenData = { node: MapNode; mode: string }
type AnswerData = { label: string; back: boolean; at: { x: number; y: number }; route: { x: number; y: number }[] }

/* The points an answer leaves from and arrives at */
function Ends() {
  return (
    <>
      <Handle type="target" position={Position.Left} className="!invisible" />
      <Handle type="source" position={Position.Right} className="!invisible" />
    </>
  )
}

/* A screen of the menu as the reader sees it in the terminal, in the o3s window */
/* Whether the map is zoomed out so far that a screen reads only as its title */
const far = (state: { transform: [number, number, number] }) => state.transform[2] < 0.3

function ScreenNode({ data, selected }: NodeProps<Node<ScreenData>>) {
  const { node, mode } = data
  const distant = useStore(far)
  // Far out, draw the window and its title only, so a map of many screens pans smoothly
  if (distant) {
    return (
      <div className="flex size-full items-center justify-center rounded-xl border bg-fd-muted px-6 text-center text-5xl font-semibold text-fd-muted-foreground">
        <Ends />
        {node.title}
      </div>
    )
  }
  return (
    <Window title={node.title ?? ""} className={`size-full ${selected ? "outline-2 outline-offset-4 outline-fd-primary" : ""}`}>
      <Ends />
      <img src={`/screens/o3s/${node.file}.${mode}.svg`} alt={node.title} width={node.image!.width} height={node.image!.height} draggable={false} />
    </Window>
  )
}

/* The commands an answer ends in, one line each */
function CommandNode({ data }: NodeProps<Node<{ node: MapNode }>>) {
  return (
    <code className="relative flex h-full flex-col justify-center rounded-lg border border-fd-primary/40 bg-fd-primary/10 px-3 font-mono text-[13px] leading-5 text-fd-primary">
      <Ends />
      {data.node.lines?.map((line) => <span key={line}>{line}</span>)}
    </code>
  )
}

/* A menu group's area, named at its top left */
function GroupNode({ data }: NodeProps<Node<{ group: MapGroup }>>) {
  return (
    <div className="size-full rounded-3xl border border-dashed border-fd-primary/40 bg-fd-primary/5">
      <span className="absolute start-12 top-6 text-6xl font-semibold text-fd-primary capitalize">{data.group.group}</span>
    </div>
  )
}

/* A line through placed corners, each corner rounded */
function through(points: { x: number; y: number }[], radius = 12) {
  return points
    .map((p, i) => {
      // The ends start and finish the line, and each corner between them turns on a curve
      if (i === 0 || i === points.length - 1) return `${i ? "L" : "M"}${p.x},${p.y}`
      const [a, b] = [points[i - 1], points[i + 1]]
      const r = Math.min(radius, Math.hypot(p.x - a.x, p.y - a.y) / 2, Math.hypot(b.x - p.x, b.y - p.y) / 2)
      const [ux, uy] = [Math.sign(a.x - p.x), Math.sign(a.y - p.y)]
      const [vx, vy] = [Math.sign(b.x - p.x), Math.sign(b.y - p.y)]
      return `L${p.x + ux * r},${p.y + uy * r} Q${p.x},${p.y} ${p.x + vx * r},${p.y + vy * r}`
    })
    .join(" ")
}

/* An answer along its placed corners, a way back dashed, each label where it was placed */
function AnswerEdge({ data, markerEnd }: EdgeProps<Edge<AnswerData>>) {
  const distant = useStore(far)
  return (
    <>
      <BaseEdge path={through(data!.route)} markerEnd={markerEnd} style={{ stroke: "var(--color-fd-muted-foreground)", strokeWidth: 1.5, strokeDasharray: data!.back ? "6 4" : undefined }} />
      {!distant && <EdgeLabelRenderer>
        <span className="nodrag nopan absolute rounded-md border bg-fd-background px-2 py-0.5 font-mono text-xs whitespace-nowrap" style={{ transform: `translate(${data!.at.x}px, ${data!.at.y}px)` }}>
          {data!.label}
        </span>
      </EdgeLabelRenderer>}
    </>
  )
}

const nodeTypes = { screen: ScreenNode, command: CommandNode, group: GroupNode }
const edgeTypes = { answer: AnswerEdge }

/* How far a chosen screen keeps clear of the bar, the zoom group and its panel: the panel on the right on wide windows,
   at the foot on phones */
function clearance() {
  const narrow = matchMedia("(max-width: 639px)").matches
  return narrow ? ({ ...bar, bottom: "60%" } as const) : ({ ...bar, right: "600px" } as const)
}

/* The canvas id of a group's area, one for its part placed by hand and one for its part laid out */
const area = (g: MapGroup) => `group-${g.group}-${g.part.replace(" ", "-")}`

/* Moves the camera to a chosen screen, or lays a group's area or the whole map along the top of the window */
function Camera({ group, screen, groups }: { group: string | undefined; screen: string | undefined; groups: MapGroup[] }) {
  const flow = useReactFlow()
  const width = useStore((s) => s.width)
  const height = useStore((s) => s.height)
  useEffect(() => {
    // Move once the canvas knows its size
    if (!width || !height) return
    const timer = setTimeout(() => {
      // A chosen screen takes the view, clear of its panel
      if (screen) return flow.fitView({ nodes: [{ id: screen }], padding: clearance(), maxZoom: 1.2, duration: 400 })
      const areas = groups.filter((g) => g.group === group).map(area)
      const inGroup = areas.length > 0
      const box = flow.getNodesBounds(inGroup ? areas : flow.getNodes())
      // Fit the width or the height, whichever is tighter, and start the view at the top so the rest follows below
      const room = { top: parseInt(bar.top), side: parseInt(bar.left), bottom: parseInt(bar.bottom) }
      const zoom = Math.min((width - 2 * room.side) / box.width, (height - room.top - room.bottom) / box.height, 1.2)
      const x = room.side + (width - 2 * room.side - box.width * zoom) / 2 - box.x * zoom
      flow.setViewport({ x, y: room.top - box.y * zoom, zoom }, { duration: inGroup ? 500 : 400 })
    }, 50)
    return () => clearTimeout(timer)
  }, [flow, group, screen, groups, width, height])
  return null
}

/* An issue on o3s about one screen, titled with its name and carrying its id */
function issue(screen: MapNode) {
  const query = new URLSearchParams({ title: `Screen: ${screen.title}`, body: `Screen \`${screen.id}\` on ${location.origin}/screens/o3s?screen=${encodeURIComponent(screen.id)}\n\n` })
  return `https://github.com/agentic-software-engineers/o3s/issues/new?${query}`
}

/* Puts a screen on the clipboard as a picture, drawn from its image at twice its size */
async function copy(screen: MapNode, mode: string) {
  const image = new Image()
  image.src = `/screens/o3s/${screen.file}.${mode}.svg`
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth * 2
  canvas.height = image.naturalHeight * 2
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  const png = new Promise<Blob>((resolve) => canvas.toBlob((blob) => resolve(blob!), "image/png"))
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })])
}

const tool = "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 max-sm:px-1.5 text-xs text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-foreground aria-pressed:bg-fd-primary/10 aria-pressed:text-fd-primary"
const noop = () => () => {}
const hashChanges = (change: () => void) => {
  addEventListener("hashchange", change)
  return () => removeEventListener("hashchange", change)
}

/** The whole o3s menu as one map: the first screen as the start and each group as a branch, every screen joined to the next by its answer. */
export function ScreenMap(props: { map: ScreenMapData }) {
  return (
    <ReactFlowProvider>
      <ScreenCanvas {...props} />
    </ReactFlowProvider>
  )
}

function ScreenCanvas({ map }: { map: ScreenMapData }) {
  const { resolvedTheme } = useTheme()
  const mounted = useSyncExternalStore(noop, () => true, () => false)
  const mode = mounted && resolvedTheme === "dark" ? "dark" : "light"
  // Open where the address points: a group's area by its hash, a screen and its tools by the query
  const group = useSyncExternalStore(hashChanges, () => location.hash.slice(1) || undefined, () => undefined)
  const [selected, setSelected] = useState(() => new URLSearchParams(location.search).get("screen") ?? undefined)
  const width = useStore((s) => s.width)
  const height = useStore((s) => s.height)
  const screen = map.nodes.find((n) => n.id === selected && n.type === "screen")
  const nodes: Node[] = [
    ...map.groups.map((g) => ({ id: area(g), type: "group", position: { x: g.x, y: g.y }, width: g.width, height: g.height, selectable: false, zIndex: -1, data: { group: g } })),
    ...map.nodes.map((node) => ({
      id: node.id,
      type: node.type,
      position: { x: node.x, y: node.y },
      width: node.width,
      height: node.height,
      selected: node.id === selected,
      data: { node, mode },
    })),
  ]
  const edges: Edge[] = map.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: "answer",
    markerEnd: { type: MarkerType.ArrowClosed, color: "var(--color-fd-muted-foreground)" },
    data: { label: edge.label, back: edge.back, at: edge.at, route: edge.route },
  }))
  // The map zooms out as far as its whole extent needs to fit the window
  const least = floor(getNodesBounds(nodes), width, height, bar)

  return (
    <div className="ase-canvas relative size-full" style={free}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        colorMode={mode}
        onlyRenderVisibleElements
        minZoom={least}
        nodesDraggable={false}
        nodesConnectable={false}
        onNodeClick={(_, node) => {
          // Group areas frame the map, and screens and commands open their panel
          if (node.type === "group") return
          setSelected(node.id)
        }}
        onPaneClick={() => setSelected(undefined)}
        proOptions={{ hideAttribution: false }}
      >
        <Ground />
        <Camera group={group} screen={screen?.id} groups={map.groups} />
        <CanvasBar><span className="truncate px-2 text-sm font-medium">o3s screens</span></CanvasBar>
        <Zoom />
        {screen && (
          <Panel position="top-right" className="!top-(--ase-canvas-top) max-sm:!top-auto max-sm:!bottom-(--ase-canvas-bottom) max-sm:!left-(--ase-content-inset) max-sm:!m-0">
            <aside className="relative flex w-[min(560px,calc(100vw-2rem))] flex-col gap-2 rounded-xl border bg-fd-background p-2 shadow-lg">
              <div className="flex flex-wrap items-center gap-1">
                <span className="me-auto px-1.5 text-sm font-medium max-sm:w-full max-sm:pe-8">{screen.title}</span>
                <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
                <a href={`/screens/o3s/${screen.file}.${mode}.svg`} download title="Save the screen as an image" className={tool}><SaveIcon /> Save</a>
                <button type="button" onClick={() => copy(screen, mode)} title="Copy the screen as an image" className={tool}><CopyIcon /> Copy</button>
                <a href={issue(screen)} title="Open an issue about this screen" className={tool}><IssueIcon /> Issue</a>
                </div>
                <button type="button" onClick={() => setSelected(undefined)} aria-label="Close" className="rounded-md p-1 text-fd-muted-foreground hover:bg-fd-accent max-sm:absolute max-sm:end-2 max-sm:top-2">
                  <X className="size-4" />
                </button>
              </div>
            </aside>
          </Panel>
        )}
      </ReactFlow>
    </div>
  )
}
