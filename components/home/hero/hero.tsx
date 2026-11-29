"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"

import { Claim } from "./claim"
import { CLEAR, ease, END } from "./timeline"
import { type Aim, WallBurst, WallHole } from "./wall-break"
import { Years } from "./years"

function useReducedMotion() {
  return useSyncExternalStore(
    (on) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)")
      m.addEventListener("change", on)
      return () => m.removeEventListener("change", on)
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

// the hero plays once by itself, centred on the stage: the years, then the claim the ship breaks through, which stays.
// With reduced motion it starts where it comes to rest.
export function Hero() {
  const reduced = useReducedMotion()
  const [clock, setClock] = useState(0)
  const [aim, setAim] = useState<Aim>({ x: 0, y: 0, left: 0, w: 0, h: 0, font: 0 })
  const box = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    // where the ship hits the broken word, so it knows where to break through and the hole where to stay
    const measure = () => {
      if (!box.current || !target.current) return
      const b = box.current.getBoundingClientRect()
      const r = target.current.getBoundingClientRect()
      // the hit letter's centre, and the whole word's box around it
      const word = target.current.parentElement!.getBoundingClientRect()
      const next = { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, left: word.left - b.left, w: word.width, h: r.height, font: parseFloat(getComputedStyle(target.current).fontSize) }
      if (next.w > 0) setAim((a) => (Math.abs(a.x - next.x) + Math.abs(a.y - next.y) + Math.abs(a.w - next.w) + Math.abs(a.font - next.font) > 0.5 ? next : a))
    }
    // again whenever the text's size changes, also after the film and with reduced motion
    const resize = new ResizeObserver(measure)
    if (box.current) resize.observe(box.current)
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      setClock(now - start)
      measure()
      if (now - start < END) frame = requestAnimationFrame(tick)
    }
    if (!reduced) frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
    }
  }, [reduced])

  const time = reduced ? END : clock
  const years = time < CLEAR

  return (
    <section aria-label="Agents can be trusted – with the right harness." className="relative h-[calc(100svh-var(--site-nav))] overflow-hidden">
      <div className="mx-auto flex h-full max-w-(--fd-layout-width) items-center px-4">
        <div ref={box} className="relative w-full text-center" style={{ opacity: years ? 1 - ease((time - (CLEAR - 400)) / 400) : 1 }}>
          {years ? (
            <Years time={time} still={reduced} />
          ) : (
            <>
              <WallHole time={time} aim={aim} />
              <div className="relative">
                <Claim time={time} target={target} />
              </div>
              <WallBurst time={time} aim={aim} />
            </>
          )}
        </div>
      </div>
    </section>
  )
}
