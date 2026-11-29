"use client"

import { useSyncExternalStore } from "react"

import Text3DFlip from "@/components/ui/text-3d-flip"

import { ease, STAGGER, YEAR_AT, YEARS, YIELD } from "./timeline"

// phones lay each year out on two lines: the year big on its own line, the question under it
function useNarrow() {
  return useSyncExternalStore(
    (on) => {
      const m = window.matchMedia("(max-width: 767px)")
      m.addEventListener("change", on)
      return () => m.removeEventListener("change", on)
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false,
  )
}

// the years one after another: each rolls in letter by letter like cubes (Magic UI's Text 3D Flip,
// blank in front, the text behind), the question right after its year as one flow, while the years
// before it shrink, dim and blur into the background
export function Years({ time, still }: { time: number; still: boolean }) {
  const narrow = useNarrow()
  // before its turn a text is already there, unseen, so its line holds its room and nothing jumps
  const flip = (text: string, className: string, from: number) =>
    still ? <span className={className}>{text}</span> : time < from ? <span className="invisible">{text}</span> : (
      <Text3DFlip as="span" play stay rotateDirection="top" staggerDuration={STAGGER / 1000} className="whitespace-nowrap"
        textClassName="text-transparent" flipTextClassName={className}>
        {text}
      </Text3DFlip>
    )
  return (
    <div aria-live="polite" className="flex h-[58svh] flex-col justify-end font-bold tracking-[-0.02em] md:h-44">
      {YEARS.filter((_, i) => time >= YEAR_AT[i] - YIELD).map(([year, question], i) => {
        // how far back this year has gone: one step for each year after it
        const age = YEAR_AT.slice(i + 1).reduce((sum, at) => sum + ease((time - at + YIELD) / 500), 0)
        const first = Math.min(1, age)
        const far = 1 / (1 + (narrow ? 0.4 : 0.9) * Math.max(0, age - 1))
        const yearSize = (narrow ? 84 + (18 - 84) * first : 56 / (1 + 0.9 * first)) * far
        const questionSize = (narrow ? 40 + (18 - 40) * first : 56 / (1 + 0.9 * first)) * far
        // a new year opens its room first, which pushes the ones before it up
        const open = ease((time - YEAR_AT[i] + YIELD) / YIELD)
        const gap = narrow ? 22 : 14
        return (
          <div key={year} className="grid" style={{ gridTemplateRows: `${open}fr`, opacity: Math.max(0.08, 1 - 0.4 * age),
            filter: age > 0 ? `blur(${age * 1.6}px)` : undefined, marginTop: gap + (6 - gap) * first }}>
            <div className="flex min-h-0 flex-col leading-[1.05] md:flex-row md:items-baseline">
              <span style={{ fontSize: yearSize }} className="max-md:font-black max-md:tracking-[-0.04em] md:pr-[0.3em]">
                {flip(year, "text-primary tabular-nums", YEAR_AT[i])}
              </span>
              <span style={{ fontSize: questionSize }} className="max-md:mt-1">
                {flip(question, "text-foreground", YEAR_AT[i] + year.length * STAGGER)}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
