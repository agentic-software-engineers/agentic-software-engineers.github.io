"use client"

import { Background, BackgroundVariant, getNodesBounds, Panel, useReactFlow, useStore } from "@xyflow/react"
import { Maximize, Minus, Plus } from "lucide-react"
import { type CSSProperties, type ReactNode, useSyncExternalStore } from "react"

import { floor } from "@/lib/canvas"

export const tool =
  "inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-2 text-sm text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-foreground focus-visible:outline-2 focus-visible:outline-fd-ring aria-pressed:bg-fd-primary/10 aria-pressed:text-fd-primary"

/* The bar and the zoom group keep these sizes, so a view fitted with the clearance below never runs under either */
const gap = 12
const barHeight = 48
const zoomHeight = 40

/** The room a fitted view leaves around its content: below the bar, above the zoom group, and a margin at each side. */
export const clearance = {
  top: `${gap + barHeight + 16}px`,
  bottom: `${gap + zoomHeight + 16}px`,
  left: "16px",
  right: "16px",
} as const

/** The smallest zoom of the canvas around it: xyflow's own, or less when its whole content needs less to fit the window
    clear of the controls, so Fit always shows all of it. */
export function useFloor() {
  return useStore((s) => floor(getNodesBounds(s.nodes, { nodeLookup: s.nodeLookup, nodeOrigin: s.nodeOrigin }), s.width, s.height, clearance))
}

/** The canvas's free room as CSS variables, for panels that sit below the bar or above the zoom group. */
export const room = { "--ase-canvas-top": `${gap + barHeight + gap}px`, "--ase-canvas-bottom": `${gap + zoomHeight + gap}px` } as CSSProperties

/* Apple devices name the command key, every other system names Ctrl */
export const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"

const hashChanges = (change: () => void) => {
  addEventListener("hashchange", change)
  return () => removeEventListener("hashchange", change)
}

/** The part of a canvas page the address names by its hash, kept current as the hash changes. */
export const useHash = () => useSyncExternalStore(hashChanges, () => location.hash.slice(1) || undefined, () => undefined)

/** The dotted ground every canvas shares, coloured by the canvas tokens, its dots the same size and spacing on screen at
    every zoom. */
export function Ground() {
  const zoom = useStore((s) => s.transform[2])
  return <Background variant={BackgroundVariant.Dots} gap={20 / zoom} size={2 / zoom} />
}

/** The bar across the top of a canvas: where you are and where you can go, in the navbar's column. */
export function CanvasBar({ children }: { children: ReactNode }) {
  return (
    <Panel position="top-left" className="ase-canvas-bar !m-0" style={{ top: gap }}>
      <nav aria-label="Canvas" style={{ height: barHeight }} className="flex items-center gap-1 rounded-xl border bg-fd-background px-2 shadow-sm">
        {children}
      </nav>
    </Panel>
  )
}

/** Zoom out, the zoom level, zoom in and fit, in one group at the canvas's lower corner. Fit keeps the content clear of
    the bar and the group. */
export function Zoom() {
  const flow = useReactFlow()
  const zoom = useStore((s) => s.transform[2])
  return (
    <Panel position="bottom-left" className="ase-canvas-zoom !m-0" style={{ bottom: gap }}>
      <div role="group" aria-label="Zoom" style={{ height: zoomHeight }} className="flex items-center gap-0.5 rounded-xl border bg-fd-background px-1 shadow-sm">
        <button type="button" className={tool} aria-label="Zoom out" title={`Zoom out (${mod} −)`} onClick={() => flow.zoomOut()}><Minus className="size-4" /></button>
        <span className="w-12 text-center text-xs tabular-nums text-fd-muted-foreground max-sm:hidden">{Math.round(zoom * 100)}%</span>
        <button type="button" className={tool} aria-label="Zoom in" title={`Zoom in (${mod} +)`} onClick={() => flow.zoomIn()}><Plus className="size-4" /></button>
        <button type="button" className={tool} aria-label="Fit to screen" title={`Fit to screen (${mod} 0)`} onClick={() => flow.fitView({ padding: clearance, duration: 300 })}><Maximize className="size-4" /></button>
      </div>
    </Panel>
  )
}
