import Image from "next/image"
import type { CSSProperties } from "react"

import { site } from "@/lib/site"

const YEARS = [
  ["2023", "Do you know ChatGPT?"],
  ["2024", "What is vibe coding?"],
  ["2025", "Do you still write code?"],
  ["2026", "Do you still review code?"],
  ["2027", "What's your harness?"],
] as const

const at = (i: number) => ({ "--i": i }) as CSSProperties

/* The column rolls one face on after each year but the last is read, every turn adding to the ones before */
const turns = YEARS.slice(1).map((_, i) => i)
const roll = {
  "--drum-turns": turns.length,
  animationName: turns.map(() => "drum-turn").join(", "),
  animationDelay: turns.map((i) => `calc(var(--hero-read) + ${i} * var(--hero-step))`).join(", "),
} as CSSProperties

/**
 * The hero plays once and rests. The year's last digit rolls like an odometer's wheel, the question under it fades
 * from one to the next, and the last year morphs into the ASE lockup in its place, above the last question. The film
 * runs in CSS alone, and its end is the page's resting state, which reduced motion shows straight away.
 */
export function Hero() {
  return (
    <section aria-label="The years of agentic coding" className="relative grid h-[calc(100svh-var(--site-nav))] place-items-center overflow-hidden">
      {/* The page's heading names the site, which the lockup the film ends on shows to the eye */}
      <h1 className="sr-only">{site.name}</h1>
      <ul className="sr-only">
        {YEARS.map(([year, question]) => (
          <li key={year}>
            {year}: {question}
          </li>
        ))}
      </ul>
      <div aria-hidden className="relative" style={at(YEARS.length - 1)}>
        <div className="hero-morph grid place-items-center">
          <div className="hero-morph-from drum-stage">
            <div className="drum-angle">
              <span className="drum-stem">{YEARS[0][0].slice(0, 3)}</span>
              <div className="drum-window">
                <div className="drum-roll" style={roll}>
                  {YEARS.map(([year]) => (
                    <span key={year} className="drum-face">
                      {year.slice(3)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* The ASE lockup as artwork draws it, in the variant that matches the theme */}
          <div className="hero-morph-to w-(--hero-lockup)">
            <Image src="/brand/lockup/light.svg" alt="" width={115} height={22} className="w-full dark:hidden" />
            <Image src="/brand/lockup/dark.svg" alt="" width={115} height={22} className="hidden w-full dark:block" />
          </div>
        </div>
        <div className="absolute top-full left-1/2 mt-(--hero-gap) grid w-[min(45rem,90vw)] -translate-x-1/2 text-center">
          {YEARS.map(([year, question], i) => (
            <p key={year} className="drum-question" style={at(i)}>
              {question}
            </p>
          ))}
        </div>
      </div>
      <svg className="absolute size-0">
        <filter id="hero-threshold">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" />
        </filter>
      </svg>
    </section>
  )
}
