"use client"

import { LikeC4Model } from "@likec4/core/model"
import { LikeC4Diagram, LikeC4MantineProvider, LikeC4ModelProvider, useCurrentView, useDiagram, useDiagramSelector, useLikeC4ViewModel } from "@likec4/diagram"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useRef, useState } from "react"

import dark from "@/.architecture/dark.json"
import light from "@/.architecture/light.json"
import { CanvasBar, clearance, Ground, mod, tool, useFloor, useHash, Zoom } from "@/components/canvas-controls"
import { architectureViews } from "@/lib/architecture"

/* One model for each theme, each drawn in its theme's colors and laid out the same, with the layouts the views' places give */
const models = { dark: LikeC4Model.create(dark as never), light: LikeC4Model.create(light as never) }

/* The library's panels and dialogs set their text in the site's type */
const type = { fontFamily: "var(--font-sans)", fontFamilyMonospace: "var(--font-mono)", headings: { fontFamily: "var(--font-sans)" } }

/** The view the address names by its hash, or the first view C4 reads when it names none. */
function useView() {
  const hash = useHash()
  // Open the view the hash names, and the first view for a hash that names none
  return architectureViews.find(({ id }) => id === hash)?.id ?? architectureViews[0].id
}

/** A link to each view of the architecture, the one shown marked current and kept whole in sight as the strip or its
    links change their width. */
function Views() {
  const view = useCurrentView()
  const strip = useRef<HTMLElement>(null)
  useEffect(() => {
    const nav = strip.current!
    const reveal = () => {
      const link = nav.querySelector<HTMLElement>("[aria-current='true']")
      // Scroll the strip just far enough to show the current link whole
      if (link) nav.scrollLeft = Math.min(link.offsetLeft, Math.max(nav.scrollLeft, link.offsetLeft + link.offsetWidth - nav.clientWidth))
    }
    const resized = new ResizeObserver(reveal)
    // Watch the strip and each link, as either may change its width once the page's fonts arrive
    for (const each of [nav, ...nav.children]) resized.observe(each)
    reveal()
    return () => resized.disconnect()
  }, [view.id])
  return (
    <nav ref={strip} aria-label="Views" className="relative me-auto flex min-w-0 gap-0.5 overflow-x-auto [scrollbar-width:none]">
      {/* Link each view, marking the one shown */}
      {architectureViews.map(({ id, title }) => (
        <a key={id} href={`#${id}`} aria-current={id === view.id || undefined}
          className={`${tool} shrink-0 whitespace-nowrap aria-[current=true]:bg-fd-primary/10 aria-[current=true]:text-fd-primary`}>
          {title}
        </a>
      ))}
    </nav>
  )
}

/** The bar over the canvas: back and forward through the views seen, a link to each view, its layout and the search. */
function Bar() {
  const diagram = useDiagram()
  const view = useCurrentView()
  const { currentIndex, history } = useDiagramSelector((state) => state.context.navigationHistory)
  const variant = useDiagramSelector((state) => state.context.elementViewVariant)
  return (
    <CanvasBar>
      <button type="button" className={tool} aria-label="Back" title="Back" disabled={currentIndex < 1} onClick={() => diagram.navigate("back")}><ChevronLeft className="size-4" /></button>
      <button type="button" className={tool} aria-label="Forward" title="Forward" disabled={currentIndex >= history.length - 1} onClick={() => diagram.navigate("forward")}><ChevronRight className="size-4" /></button>
      <Views />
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

/** Hands the canvas's smallest zoom from inside the diagram's store up to the diagram, which takes it as a prop. */
function Floor({ onFloor }: { onFloor: (zoom: number) => void }) {
  const least = useFloor()
  useEffect(() => onFloor(least), [least, onFloor])
  return null
}

/** A view on a canvas, opening the views its parts lead to at their own hash in the page's address. */
function Canvas({ view }: { view: string }) {
  const model = useLikeC4ViewModel(view as never)
  const [least, setLeast] = useState<number>()
  return (
    <LikeC4Diagram
      view={model.$layouted}
      pannable
      zoomable
      minZoom={least}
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
      onNavigateTo={(to) => location.replace(`#${to}`)}
    >
      <Floor onFloor={setLeast} />
      <Ground />
      <Bar />
      <Zoom />
    </LikeC4Diagram>
  )
}

/** The o3s architecture at the view the address names, in the page's theme, filling the room it is given. The view
    shown stays when the theme changes. */
export function Architecture() {
  const view = useView()
  const { resolvedTheme } = useTheme()
  const scheme = resolvedTheme === "light" ? "light" : "dark"
  return (
    <div data-view={view} className="ase-architecture ase-canvas relative size-full">
      <LikeC4MantineProvider forceColorScheme={scheme} theme={type}>
        <LikeC4ModelProvider key={scheme} likec4model={models[scheme]}>
          <Canvas view={view} />
        </LikeC4ModelProvider>
      </LikeC4MantineProvider>
    </div>
  )
}
