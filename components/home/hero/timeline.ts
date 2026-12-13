/** The hero plays once by itself, like a short film. Here is every moment of it, in milliseconds from load. */

export const YEARS = [
  ["2023", "What is vibe coding?"],
  ["2024", "Do you still write code?"],
  ["2025", "Do you still review code?"],
  ["2026", "What's your harness?"],
] as const
/** A piece of the claim or the answer: its text, and what it is to the film. */
export type Segment = {
  text: string
  /** The word the ship breaks out. */
  broken?: boolean
  /** A word a marker draws over once the answer stands. */
  marked?: boolean
  /** On phones this piece starts a line of its own. */
  phoneBreak?: boolean
}
/** The claim, whose closing stop gives way to the answer once the ship has broken through. */
export const CLAIM: Segment[] = [{ text: "Agents can " }, { text: "never", broken: true }, { text: " be " }, { text: "trusted", marked: true }, { text: "." }]
export const ANSWER: Segment[] = [{ text: "with the " }, { text: "right harness.", marked: true, phoneBreak: true }]
export const BROKEN = CLAIM.find((segment) => segment.broken)!.text
const length = (segments: Segment[]) => segments.reduce((sum, segment) => sum + segment.text.length, 0)
export const CLAIM_LEN = length(CLAIM)
export const ANSWER_LEN = length(ANSWER)
const STOP_LEN = CLAIM.at(-1)!.text.length

/**
 * The film's rhythms count whole frames of a 60 Hz display, so each one lands on the same beat on 60 and 120 Hz
 * screens alike.
 */
const FRAME = 1000 / 60
const frame = (at: number) => Math.round(at / FRAME)
/** The frames for a typed character, a letter turning in a year and a deleted character. */
const CHAR_FRAMES = 3
const STAGGER_FRAMES = 2
const ERASE_FRAMES = 4
export const CHAR = CHAR_FRAMES * FRAME
export const STAGGER = STAGGER_FRAMES * FRAME
const ERASE_CHAR = ERASE_FRAMES * FRAME

/**
 * A year has rolled in after its letters' stagger and the spring settling, stays a moment, then moves
 * back shortly before the next one starts.
 */
const FLIP = ([year, question]: readonly [string, string]) => (year.length + 1 + question.length) * STAGGER + 450
const HOLD = 500
export const YIELD = 300
export const YEAR_AT = YEARS.reduce<number[]>((at, _, i) => [...at, i === 0 ? 300 : at[i - 1] + FLIP(YEARS[i - 1]) + HOLD + YIELD], [])

/** The last year stays a moment, then the years fade and the claim types in. */
export const CLEAR = YEAR_AT[3] + FLIP(YEARS[3]) + HOLD + 400
export const CLAIM_AT = CLEAR + 500
/** The finished claim stands a moment before the ship breaks through. */
export const BREAK = CLAIM_AT + CLAIM_LEN * CHAR + 1100
/** The ship flies at the viewer for this long, and a moment later the closing stop goes and the answer follows. */
export const PAST = 1000
export const ERASE = BREAK + PAST + 650
export const ANSWER_AT = ERASE + STOP_LEN * ERASE_CHAR
/** Once the answer stands, markers draw over the marked words, each a moment after the one before. */
export const MARKS = ANSWER_AT + ANSWER_LEN * CHAR + 300
export const MARK = 450
export const MARK_GAP = 360
const MARKED = [...CLAIM, ...ANSWER].filter((segment) => segment.marked).length
/** Where the hero comes to rest. */
export const END = MARKS + (MARKED - 1) * MARK_GAP + MARK + 400

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3)
/** How many characters stand at a time, counted in whole frames from a start, one every few frames. */
const typed = (time: number, at: number, frames = CHAR_FRAMES) => Math.max(0, Math.floor((frame(time) - frame(at)) / frames))
/** How much of the claim and of the answer shows: typed in, then the claim's closing stop deleted. */
export const claimShown = (time: number) => Math.min(CLAIM_LEN, typed(time, CLAIM_AT)) - Math.min(STOP_LEN, typed(time, ERASE, ERASE_FRAMES))
export const answerShown = (time: number) => Math.min(ANSWER_LEN, typed(time, ANSWER_AT))
