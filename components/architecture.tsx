"use client"

import "@likec4/diagram/styles.css"

import { LikeC4Model } from "@likec4/core/model"
import { LikeC4Diagram, LikeC4MantineProvider, LikeC4ModelProvider, useCurrentView, useDiagram, useDiagramSelector, useLikeC4ViewModel } from "@likec4/diagram"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { useTheme } from "next-themes"
import { Suspense, use, useState } from "react"

import { CanvasBar, clearance, Ground, mod, tool, Zoom } from "@/components/canvas-controls"
import { architecturePage } from "@/lib/architecture"

type Scheme = "dark" | "light"

/* One model for each theme, each drawn in its theme's colors and laid out the same, fetched once a visit */
const models = new Map<Scheme, Promise<LikeC4Model>>()

/** The model in a theme's colors, with the layouts the views' places give. */
function model(scheme: Scheme) {
  // Fetch a theme's model the first time the page asks for it
  if (!models.has(scheme)) {
    models.set(scheme, fetch(`/architecture/o3s/model.${scheme}.json`).then((response) => response.json()).then((dump) => LikeC4Model.create(dump)))
  }
  return models.get(scheme)!
}

/* The library's panels and dialogs set their text in the site's type */
const type = { fontFamily: "var(--font-sans)", fontFamilyMonospace: "var(--font-mono)", headings: { fontFamily: "var(--font-sans)" } }

/** The bar over the canvas: back and forward through the views seen, the view's title, its layout and the search. */
function Bar() {
  const diagram = useDiagram()
  const view = useCurrentView()
  const { currentIndex, history } = useDiagramSelector((state) => state.context.navigationHistory)
  const variant = useDiagramSelector((state) => state.context.elementViewVariant)
  return (
    <CanvasBar>
      <button type="button" className={tool} aria-label="Back" title="Back" disabled={currentIndex < 1} onClick={() => diagram.navigate("back")}><ChevronLeft className="size-4" /></button>
      <button type="button" className={tool} aria-label="Forward" title="Forward" disabled={currentIndex >= history.length - 1} onClick={() => diagram.navigate("forward")}><ChevronRight className="size-4" /></button>
      <h1 className="me-auto truncate px-2 text-sm font-medium">{view.title}</h1>
      {/* A view of elements shows them as a diagram or as a graph, chosen on wide windows */}
      {view._type === "element" && (
        <div role="group" aria-label="Layout" className="flex rounded-lg border p-0.5 max-sm:hidden">
          {(["diagram", "graph"] as const).map((each) => (
            <button key={each} type="button" aria-pressed={variant === each} className={`${tool} h-7 capitalize`} onClick={() => diagram.switchElementViewVariant(each)}>{each}</button>
          ))}
        </div>
      )}
      <button type="button" className={tool} aria-label="Search the model" title={`Search the model (${mod} K)`} onClick={() => diagram.openSearch()}>
        <Search className="size-4" />
        <span className="max-sm:hidden">Search</span>
        <kbd className="ms-1 rounded border px-1 text-xs max-sm:hidden">{mod} K</kbd>
      </button>
    </CanvasBar>
  )
}

/** A view on a canvas, opening the views its parts lead to at their own addresses. */
function Canvas({ view, onView }: { view: string; onView: (view: string) => void }) {
  const shown = useLikeC4ViewModel(view as never)
  return (
    <LikeC4Diagram
      view={shown.$layouted}
      pannable
      zoomable
      controls={false}
      fitView
      fitViewPadding={clearance}
      background="solid"
      enableSearch
      enableElementDetails
      enableRelationshipDetails
      enableDynamicViewWalkthrough
      enableFocusMode
      showNavigationButtons={false}
      onNavigateTo={(to) => {
        onView(to)
        history.replaceState(null, "", architecturePage(to))
      }}
    >
      <Ground />
      <Bar />
      <Zoom />
    </LikeC4Diagram>
  )
}

/** The model in the given theme around a view of it. */
function Themed({ scheme, view, onView }: { scheme: Scheme; view: string; onView: (view: string) => void }) {
  return (
    <LikeC4MantineProvider forceColorScheme={scheme} theme={type}>
      <LikeC4ModelProvider key={scheme} likec4model={use(model(scheme))}>
        <Canvas view={view} onView={onView} />
      </LikeC4ModelProvider>
    </LikeC4MantineProvider>
  )
}

/** The o3s architecture from the given view, in the page's theme, filling the room it is given. The view shown stays
    when the theme changes. */
export function Architecture({ view }: { view: string }) {
  const [current, setCurrent] = useState(view)
  const { resolvedTheme } = useTheme()
  const scheme = resolvedTheme === "light" ? "light" : "dark"
  return (
    <div className="ase-architecture ase-canvas relative size-full">
      <Suspense>
        <Themed scheme={scheme} view={current} onView={setCurrent} />
      </Suspense>
    </div>
  )
}
