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

/**
 * The film's clock: it runs while the hero is on screen and the page is shown, picks up where it stopped when
 * they come back, and rests at the end.
 */
function useFilmClock(stage: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [time, setTime] = useState(0)
  useEffect(() => {
    const element = stage.current
    // Run once motion is enabled and the stage has mounted
    if (!enabled || !element) return
    let elapsed = 0
    let last: number | null = null
    let request = 0
    let inView = false
    // Advance time from frame to frame, starting on the first frame after each start, to keep the display's beat
    const tick = (now: number) => {
      // Add the time since the frame before
      if (last !== null) elapsed += now - last
      last = now
      setTime(elapsed)
      request = elapsed < END ? requestAnimationFrame(tick) : 0
    }
    // Start or stop the frames as the hero comes into view, leaves it, or the page is hidden
    const update = () => {
      const run = inView && document.visibilityState === "visible" && elapsed < END
      // Request frames once the film runs
      if (run && !request) {
        last = null
        request = requestAnimationFrame(tick)
      } else if (!run && request) {
        // Cancel the pending frame once the film pauses
        cancelAnimationFrame(request)
        request = 0
      }
    }
    const view = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      update()
    })
    view.observe(element)
    document.addEventListener("visibilitychange", update)
    return () => {
      cancelAnimationFrame(request)
      view.disconnect()
      document.removeEventListener("visibilitychange", update)
    }
  }, [stage, enabled])
  return time
}

/**
 * The hero plays once by itself, centred on the stage: the years, then the claim the ship breaks through, which stays.
 * With reduced motion it starts where it comes to rest.
 */
export function Hero() {
  const reduced = useReducedMotion()
  const stage = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLSpanElement>(null)
  const clock = useFilmClock(stage, !reduced)
  const [aim, setAim] = useState<Aim>({ x: 0, y: 0, left: 0, w: 0, h: 0, font: 0 })

  // Measure where the ship hits the broken word whenever the stage changes size, so the ship knows where to
  // break through and the hole where to stay
  useEffect(() => {
    const element = box.current
    // Wait for the stage box to mount
    if (!element) return
    const measure = () => {
      // Measure once the hit letter has rendered
      if (!target.current) return
      const b = element.getBoundingClientRect()
      const r = target.current.getBoundingClientRect()
      // Take the hit letter's centre, and the whole word's box around it
      const word = target.current.parentElement!.getBoundingClientRect()
      const next = { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, left: word.left - b.left, w: word.width, h: r.height, font: parseFloat(getComputedStyle(target.current).fontSize) }
      // Apply a measure of a laid-out word, keeping the aim steady through subpixel changes
      if (next.w > 0) setAim((a) => (Math.abs(a.x - next.x) + Math.abs(a.y - next.y) + Math.abs(a.w - next.w) + Math.abs(a.font - next.font) > 0.5 ? next : a))
    }
    const resize = new ResizeObserver(measure)
    resize.observe(element)
    return () => resize.disconnect()
  }, [])

  const time = reduced ? END : clock
  const years = time < CLEAR

  return (
    <section ref={stage} aria-label="Agents can be trusted – with the right harness." className="relative h-[calc(100svh-var(--site-nav))] overflow-hidden">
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
