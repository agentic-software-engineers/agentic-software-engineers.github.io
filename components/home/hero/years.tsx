"use client"

import { useSyncExternalStore } from "react"

import Text3DFlip from "@/components/ui/text-3d-flip"

import { ease, STAGGER, YEAR_AT, YEARS, YIELD } from "./timeline"

/** Phones lay each year out on two lines: the year big on its own line, the question under it. */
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

type Year = readonly [string, string]

/** One year's line, sized and faded by how far back it has gone. A held line keeps the same room, unseen. */
function YearLine({ entry: [year, question], index, time, narrow, still, held }: {
  entry: Year; index: number; time: number; narrow: boolean; still: boolean; held?: boolean
}) {
  // Count how far back this year has gone, one step for each year after it
  const age = YEAR_AT.slice(index + 1).reduce((sum, at) => sum + ease((time - at + YIELD) / 500), 0)
  const first = Math.min(1, age)
  const far = 1 / (1 + (narrow ? 0.4 : 0.9) * Math.max(0, age - 1))
  const yearSize = (narrow ? 84 + (18 - 84) * first : 56 / (1 + 0.9 * first)) * far
  const questionSize = (narrow ? 40 + (18 - 40) * first : 56 / (1 + 0.9 * first)) * far
  // Open a new year's room first, which pushes the ones before it up
  const open = ease((time - YEAR_AT[index] + YIELD) / YIELD)
  const gap = narrow ? 22 : 14
  // Roll each text in letter by letter like turning cubes, and hold its room hidden before its turn
  const flip = (text: string, className: string, from: number) =>
    still || held ? <span className={className}>{text}</span> : time < from ? <span className="invisible">{text}</span> : (
      <Text3DFlip as="span" play stay rotateDirection="top" staggerDuration={STAGGER / 1000} className="justify-center whitespace-nowrap"
        textClassName="text-transparent" flipTextClassName={className}>
        {text}
      </Text3DFlip>
    )
  return (
    <div aria-hidden={held || undefined} className={`grid ${held ? "invisible" : ""}`}
      style={{ gridTemplateRows: `${open}fr`, opacity: Math.max(0.08, 1 - 0.4 * age), filter: age > 0 ? `blur(${age * 1.6}px)` : undefined, marginTop: gap + (6 - gap) * first }}>
      <div className="flex min-h-0 flex-col items-center leading-[1.05] md:flex-row md:items-baseline">
        <span style={{ fontSize: yearSize }} className="max-md:font-black max-md:tracking-[-0.04em] md:pr-[0.3em]">
          {flip(year, "text-primary tabular-nums", YEAR_AT[index])}
        </span>
        <span style={{ fontSize: questionSize }} className="max-md:mt-1">
          {flip(question, "text-foreground", YEAR_AT[index] + year.length * STAGGER)}
        </span>
      </div>
    </div>
  )
}

/**
 * The years one after another, the question right after its year as one flow, while the years before it shrink,
 * dim and blur into the background. They are held once more below the newest, unseen, so the newest stands in the
 * middle.
 */
export function Years({ time, still }: { time: number; still: boolean }) {
  const narrow = useNarrow()
  const shown = YEARS.filter((_, i) => time >= YEAR_AT[i] - YIELD)
  const props = { time, narrow, still }
  return (
    <div aria-live="polite" className="flex flex-col items-center font-bold tracking-[-0.02em]">
      {shown.map((entry, i) => <YearLine key={entry[0]} entry={entry} index={i} {...props} />)}
      {shown.slice(0, -1).map((entry, i) => <YearLine key={`held-${entry[0]}`} entry={entry} index={i} held {...props} />)}
    </div>
  )
}
