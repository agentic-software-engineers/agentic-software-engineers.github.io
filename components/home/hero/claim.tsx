"use client"

import { useLayoutEffect, useRef } from "react"

import { ANSWER, ANSWER_AT, answerShown, BREAK, CLAIM, CLAIM_AT, CLAIM_LEN, claimShown, ease, ERASE, MARK, MARK_GAP, MARKS, type Segment } from "./timeline"

/** A marker in the brand cyan drawn left to right behind a word, the word keeping its colour. */
function Mark({ children, p }: { children: React.ReactNode; p: number }) {
  return (
    <span className="bg-no-repeat [box-decoration-break:clone]"
      style={{ backgroundImage: "linear-gradient(var(--ase-signal-teal), var(--ase-signal-teal))", backgroundSize: `${ease(p) * 100}% 100%`,
        ...(p > 0.5 ? { textShadow: "none" } : {}) }}>
      {children}
    </span>
  )
}

/**
 * Segments laid out in full from the start, each character in an element of its own, and typing only shows them, so
 * every line keeps one layout, width and place from the first frame to the last. Each character carries its place in
 * the text, for the caret to find.
 */
function Typed({ segments, shown, time, target, firstMark }: {
  segments: Segment[]; shown: number; time: number; target?: React.Ref<HTMLSpanElement>; firstMark: number
}) {
  let at = 0
  let marks = firstMark
  return segments.map((segment, i) => {
    const start = at
    at += segment.text.length
    // Aim the ship at the broken word's middle letter
    const hit = segment.broken ? Math.floor(segment.text.length / 2) : -1
    const letters = [...segment.text].map((letter, k) => (
      <span key={k} ref={k === hit ? target : undefined} data-char={start + k} className={start + k < shown ? undefined : "invisible"}>
        {letter}
      </span>
    ))
    const mark = segment.marked ? marks++ : -1
    return (
      // Give a piece that starts a line on phones the gap to the line above that the answer keeps to the claim
      <span key={i} className={segment.phoneBreak ? "max-md:mx-auto max-md:mt-(--line-gap) max-md:block max-md:w-fit" : undefined}>
        {segment.broken ? (
          // Set the broken word in capitals, on phones bigger on a line of its own, and leave its room to the hole
          <span className="inline-block w-fit uppercase max-md:mx-auto max-md:my-[0.75em] max-md:block max-md:text-[1.5em] max-md:leading-none"
            style={time >= BREAK ? { opacity: 0 } : undefined}>
            {letters}
          </span>
        ) : segment.marked ? (
          <Mark p={(time - MARKS - mark * MARK_GAP) / MARK}>{letters}</Mark>
        ) : letters}
      </span>
    )
  })
}

/**
 * The claim types in. Once the ship has broken its word out, the closing stop goes and the answer follows on a
 * line of its own, a little lower so it clears the hole. Markers then draw over the marked words, and the caret stops.
 * The caret is one bar over the block, set at the right edge of the character typed last, so the lines hold only
 * their characters.
 */
export function Claim({ time, target }: { time: number; target: React.Ref<HTMLSpanElement> }) {
  const block = useRef<HTMLDivElement>(null)
  const claim = useRef<HTMLParagraphElement>(null)
  const answer = useRef<HTMLParagraphElement>(null)
  const caret = useRef<HTMLSpanElement>(null)
  const claimMarks = CLAIM.filter((segment) => segment.marked).length
  const answering = time >= ANSWER_AT
  const claimTyped = claimShown(time)
  const answerTyped = answerShown(time)
  // Place the caret on the claim while it types and waits for its answer, then on the answer until it stands
  const line = answering ? (time < MARKS ? answer : null) : time >= CLAIM_AT && (claimTyped < CLAIM_LEN || time >= ERASE) ? claim : null
  const last = (answering ? answerTyped : claimTyped) - 1

  useLayoutEffect(() => {
    const bar = caret.current
    const letter = line?.current?.querySelector<HTMLElement>(`[data-char="${last}"]`)
    // Wait for the block and the caret to mount
    if (!bar || !block.current) return
    // Hide the caret until a typed character holds its place
    if (!letter) {
      bar.style.visibility = "hidden"
      return
    }
    const b = block.current.getBoundingClientRect()
    const r = letter.getBoundingClientRect()
    const size = parseFloat(getComputedStyle(letter).fontSize)
    bar.style.visibility = "visible"
    bar.style.height = `${size * 0.9}px`
    // Set a bar of 0.9 em right after the character, its foot 0.1 em above the character's lower edge
    bar.style.transform = `translate(${r.right - b.left + size * 0.12}px, ${r.bottom - b.top - size}px)`
  })

  return (
    <div ref={block} className="relative mx-auto max-w-[14em] text-[46px] [--line-gap:0.3em] leading-[1.08] font-bold tracking-[-0.025em] [text-shadow:0_0_14px_var(--background),0_0_4px_var(--background)] md:max-w-none md:text-[64px] md:leading-[1.15] md:tracking-[-0.02em]">
      <p ref={claim}>
        <Typed segments={CLAIM} shown={claimTyped} time={time} target={target} firstMark={0} />
      </p>
      <p ref={answer} className="mt-(--line-gap) md:mt-[0.55em]">
        <Typed segments={ANSWER} shown={answerTyped} time={time} firstMark={claimMarks} />
      </p>
      <span ref={caret} aria-hidden="true" className="invisible absolute top-0 left-0 w-[3px] animate-[caret_1s_steps(1)_infinite] bg-primary md:w-1" />
    </div>
  )
}
