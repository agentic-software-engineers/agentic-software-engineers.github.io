import { ANSWER, ANSWER_AT, BREAK, ERASE, erased, SENTENCE, SENTENCE_AT, SENTENCE_LEN, typed } from "./timeline"

// the sentence's size, also used for the letters of "never" flying off
export const SENTENCE_TYPE = "max-w-[14em] text-[46px] leading-[1.08] font-bold tracking-[-0.025em] md:text-[64px] md:leading-[1.15] md:tracking-[-0.02em]"

function Caret() {
  return <span aria-hidden="true" className="ml-1 inline-block h-[0.95em] w-[3px] translate-y-[0.12em] animate-[caret_1s_steps(1)_infinite] bg-primary md:w-1" />
}

// "Agents can never be trusted." types in; once the ship has taken "never", the full stop goes and
// "– with the right harness." follows on its own line. "never" keeps its room, where the hole stays.
// On phones "never" stands on its own line, a big target for the ship.
export function Sentence({ time, target }: { time: number; target: React.Ref<HTMLSpanElement> }) {
  const { before, hit, after, end } = SENTENCE
  const n = typed(time, SENTENCE_AT)
  const shown = (text: string, from: number) => text.slice(0, Math.max(0, n - from))
  const answer = ANSWER.slice(0, typed(time, ANSWER_AT))
  const word = "inline-block whitespace-pre max-md:table"
  return (
    // the finished sentence, unseen, holds the room for every line, so the first line never moves
    <div className="grid *:[grid-area:1/1]">
      <p aria-hidden="true" className={`invisible ${SENTENCE_TYPE}`}>
        {before}<span className={word}>{hit}</span>{after}<br />{ANSWER}
      </p>
      <p className={`${SENTENCE_TYPE} [text-shadow:0_0_14px_var(--background),0_0_4px_var(--background)]`}>
        {shown(before, 0)}
        <span ref={target} className={word} style={{ opacity: time >= BREAK ? 0 : 1 }}>
          {shown(hit, before.length)}
        </span>
        {shown(after, before.length + hit.length)}
        {shown(end, SENTENCE_LEN - end.length).slice(0, end.length - erased(time))}
        {answer && <br />}
        {answer}
        {(n < SENTENCE_LEN || time >= ERASE) && <Caret />}
      </p>
    </div>
  )
}
