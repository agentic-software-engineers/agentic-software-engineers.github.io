import { ANSWER, ANSWER_AT, answerShown, BREAK, CLAIM, CLAIM_AT, CLAIM_LEN, claimShown, ease, ERASE, MARK, MARK_GAP, MARKS, type Segment } from "./timeline"

// a marker in the brand cyan drawn left to right behind a word, the word keeping its colour
function Mark({ children, p }: { children: React.ReactNode; p: number }) {
  return (
    <span className="bg-no-repeat [box-decoration-break:clone]"
      style={{ backgroundImage: "linear-gradient(var(--ase-cyan), var(--ase-cyan))", backgroundSize: `${ease(p) * 100}% 100%`,
        ...(p > 0.5 ? { textShadow: "none" } : {}) }}>
      {children}
    </span>
  )
}

// the caret is a bar at the right edge of the letter it follows, drawn from the baseline up and kept out of the line's
// flow, so the line's width and place stay the same wherever it stands
function Caret() {
  return <span aria-hidden="true" className="absolute bottom-[0.1em] left-[calc(100%+0.12em)] h-[0.9em] w-[3px] animate-[caret_1s_steps(1)_infinite] bg-primary md:w-1" />
}

// segments laid out in full from the start, each character in an element of its own and the ones still to come
// hidden, so every line keeps one width and place from the first frame to the last. The caret follows the last shown
// character.
function Typed({ segments, shown, caret, time, target, firstMark }: {
  segments: Segment[]; shown: number; caret: boolean; time: number; target?: React.Ref<HTMLSpanElement>; firstMark: number
}) {
  let at = 0
  let marks = firstMark
  return segments.map((segment, i) => {
    const start = at
    at += segment.text.length
    // the broken word's middle letter is where the ship hits
    const hit = segment.broken ? Math.floor(segment.text.length / 2) : -1
    const letters = [...segment.text].map((letter, k) => (
      <span key={k} ref={k === hit ? target : undefined} className={start + k < shown ? "relative" : "relative invisible"}>
        {letter}
        {caret && shown === start + k + 1 && <Caret />}
      </span>
    ))
    const mark = segment.marked ? marks++ : -1
    return (
      // a piece that starts a line on phones keeps the same gap to the line above as the answer keeps to the claim
      <span key={i} className={segment.phoneBreak ? "max-md:mx-auto max-md:mt-(--line-gap) max-md:block max-md:w-fit" : undefined}>
        {segment.broken ? (
          // the broken word stands in capitals, on phones bigger on a line of its own, and leaves its room to the hole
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

// the claim types in. Once the ship has broken its word out, the closing stop goes and the answer follows on a
// line of its own, a little lower so it clears the hole. Markers then draw over the marked words, and the caret stops.
export function Claim({ time, target }: { time: number; target: React.Ref<HTMLSpanElement> }) {
  const claimMarks = CLAIM.filter((segment) => segment.marked).length
  const answering = time >= ANSWER_AT
  return (
    <div className="mx-auto max-w-[14em] text-[46px] [--line-gap:0.3em] leading-[1.08] font-bold tracking-[-0.025em] [text-shadow:0_0_14px_var(--background),0_0_4px_var(--background)] md:max-w-none md:text-[64px] md:leading-[1.15] md:tracking-[-0.02em]">
      <p>
        <Typed segments={CLAIM} shown={claimShown(time)} time={time} target={target} firstMark={0}
          caret={time >= CLAIM_AT && (claimShown(time) < CLAIM_LEN || time >= ERASE) && !answering} />
      </p>
      <p className="mt-(--line-gap) md:mt-[0.55em]">
        <Typed segments={ANSWER} shown={answerShown(time)} time={time} firstMark={claimMarks} caret={answering && time < MARKS} />
      </p>
    </div>
  )
}
