// the hero plays once by itself, like a short film; every moment of it, in milliseconds from load

export const YEARS = [
  ["2023", "What is vibe coding?"],
  ["2024", "Do you still write code?"],
  ["2025", "Do you still review code?"],
  ["2026", "What's your harness?"],
] as const
// the ship breaks "never" out of the sentence; the full stop gives way to the answer
export const SENTENCE = { before: "Agents can ", hit: "never", after: " be trusted", end: "." } as const
export const ANSWER = "– with the right harness."

// a typed character, a letter turning in a year, a deleted character
export const CHAR = 42
export const STAGGER = 30
const ERASE_CHAR = 70

// a year has rolled in after its letters' stagger and the spring settling, stays half a second, then
// moves back a moment before the next one starts
const FLIP = ([year, question]: readonly [string, string]) => (year.length + 1 + question.length) * STAGGER + 450
const HOLD = 500
export const YIELD = 300
export const YEAR_AT = YEARS.reduce<number[]>((at, _, i) => [...at, i === 0 ? 300 : at[i - 1] + FLIP(YEARS[i - 1]) + HOLD + YIELD], [])

// 2026 stays a moment, then the years fade and the sentence types in
export const CLEAR = YEAR_AT[3] + FLIP(YEARS[3]) + HOLD + 400
export const SENTENCE_AT = CLEAR + 500
export const SENTENCE_LEN = Object.values(SENTENCE).join("").length
// the finished sentence stands a moment before the ship breaks through
export const BREAK = SENTENCE_AT + SENTENCE_LEN * CHAR + 1100
// the ship flies at the viewer for this long; half a second later the full stop goes and the answer follows
export const PAST = 1000
export const ERASE = BREAK + PAST + 650
export const ANSWER_AT = ERASE + SENTENCE.end.length * ERASE_CHAR
// where the hero comes to rest
export const END = ANSWER_AT + ANSWER.length * CHAR + 600

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3)
// how many characters are typed at a time, from a start
export const typed = (time: number, at: number, ms = CHAR) => Math.max(0, Math.floor((time - at) / ms))
export const erased = (time: number) => Math.min(SENTENCE.end.length, typed(time, ERASE, ERASE_CHAR))
