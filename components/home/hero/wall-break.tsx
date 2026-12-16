import Image from "next/image"

import { BREAK, BROKEN, clamp, ease, PAST } from "./timeline"

/**
 * Where the ship hits, measured in the hero: the hit letter's centre, the word's left edge and width, the
 * letter's height and font size.
 */
export type Aim = { x: number; y: number; left: number; w: number; h: number; font: number }

/** A fixed scatter, so the wall breaks the same way every time. */
const rnd = (k: number) => {
  const x = Math.sin(k * 12.9898) * 43758.5453
  return x - Math.floor(x)
}
/** Cracks run out from the break in jagged steps, in units of the hole's size. */
const CRACKS = Array.from({ length: 10 }, (_, i) => {
  let a = (i / 10) * Math.PI * 2 + rnd(i) * 0.5
  const points = [[0, 0]]
  // Step the crack outward, turning it a little at each step
  for (let k = 1; k <= 5; k++) {
    a += (rnd(i * 7 + k) - 0.5) * 0.7
    const r = (k / 5) * (0.55 + rnd(i + 40) * 0.45)
    points.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  return "M" + points.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join(" L")
})
/** Pieces of wall: direction, how far, size, spin and a rough outline. */
const SHARDS = Array.from({ length: 16 }, (_, i) => ({
  a: (i / 16) * Math.PI * 2 + rnd(i + 90) * 0.4,
  far: 0.8 + rnd(i + 120) * 1.4,
  size: 10 + rnd(i + 150) * 22,
  spin: (rnd(i + 180) - 0.5) * 900,
  shape: `polygon(${rnd(i + 210) * 40}% 0, 100% ${rnd(i + 240) * 50}%, ${60 + rnd(i + 270) * 40}% 100%, 0 ${50 + rnd(i + 300) * 50}%)`,
}))

/** The hole takes the logo's shape: the ship that went through. */
const SHIP_SHAPE = {
  maskImage: "url(/logo.svg)",
  maskSize: "contain",
  maskRepeat: "no-repeat",
  maskPosition: "center",
} as const

const size = (aim: Aim) => aim.h * 1.9
const at = (aim: Aim, scale: number) => ({ left: aim.x, top: aim.y, transform: `translate(-50%,-50%) scale(${scale})` })

/** Behind the claim: the cracks, then the ship-shaped hole with its rim, both to stay. */
export function WallHole({ time, aim }: { time: number; aim: Aim }) {
  const after = time - BREAK
  // Show the hole once the ship has broken through
  if (after < 0) return null
  const s = size(aim)
  const crack = ease(after / 160)
  const pop = 0.85 + 0.15 * ease(after / 140)
  return (
    <>
      <svg aria-hidden="true" viewBox="-1 -1 2 2" className="absolute overflow-visible" style={{ ...at(aim, 1), width: s * 2.4, height: s * 2.4 }}>
        {CRACKS.map((d, i) => (
          <path key={i} d={d} pathLength={1} fill="none" stroke="var(--wall-crack)" strokeWidth={0.011} strokeLinejoin="round"
            strokeDasharray="1 1" strokeDashoffset={1 - crack * (0.75 + (0.25 * ((i * 7) % 4)) / 3)} />
        ))}
      </svg>
      <span aria-hidden="true" className="absolute bg-(--wall-hole-rim)" style={{ ...SHIP_SHAPE, ...at(aim, 1.07 * pop), width: s, height: s }} />
      <span aria-hidden="true" className="absolute bg-(image:--wall-hole-depth)" style={{ ...SHIP_SHAPE, ...at(aim, pop), width: s, height: s }} />
    </>
  )
}

/**
 * In front of the claim: light out of the hole, the ship flying straight at the viewer on its own line
 * until it passes the camera, the pieces of wall and the broken word's letters.
 */
export function WallBurst({ time, aim }: { time: number; aim: Aim }) {
  const after = time - BREAK
  // Show the burst from the break until its pieces have flown
  if (after < 0 || after > 1100) return null
  const s = size(aim)
  const unit = aim.h / 74
  const toward = clamp(after / PAST)
  const go = ease(after / 900)
  return (
    <>
      {after < PAST && (
        <>
          <span aria-hidden="true" className="absolute rounded-full"
            style={{ ...at(aim, 0.5 + ease(after / 250) * 0.6), width: s * 2.2, height: s * 2.2, opacity: 0.8 * (1 - clamp(after / 500)),
              background: "radial-gradient(circle, color-mix(in oklab, var(--ase-signal-teal), white 60%) 0%, color-mix(in oklab, var(--ase-signal-teal) 45%, transparent) 35%, transparent 68%)" }} />
          <Image src="/logo.svg" alt="" aria-hidden="true" width={240} height={240} className="absolute z-20 drop-shadow-[0_0_18px_var(--ase-signal-teal)]"
            style={{ ...at(aim, 0.9 + Math.pow(toward, 2.4) * 24), width: s, height: s,
              opacity: 1 - clamp((toward - 0.82) / 0.18), filter: `blur(${clamp((toward - 0.6) / 0.4) * 8}px)` }} />
        </>
      )}
      {SHARDS.map((shard, i) => {
        const fly = ease(after / 1000)
        const d = s * (0.35 + fly * shard.far)
        return (
          <span key={i} aria-hidden="true" className="absolute bg-(image:--wall-shard)"
            style={{ left: aim.x + Math.cos(shard.a) * d, top: aim.y + Math.sin(shard.a) * d + fly * fly * s * 0.6,
              width: shard.size * unit, height: shard.size * unit, clipPath: shard.shape, opacity: 1 - clamp((after - 500) / 600),
              transform: `translate(-50%,-50%) rotate(${shard.spin * fly}deg) scale(${1 + fly * 1.6})` }} />
        )
      })}
      {after < 1000 && [...BROKEN].map((letter, i, letters) => (
        <span key={i} aria-hidden="true" className="absolute font-bold uppercase"
          style={{ left: aim.left + (i * aim.w) / letters.length, top: aim.y, fontSize: aim.font, lineHeight: 1, opacity: 1 - clamp(after / 1000),
            transform: `translate(${(i - Math.floor(letters.length / 2)) * 110 * go * unit}px, calc(-50% - ${(120 + i * 60) * go * unit}px)) rotate(${(i % 2 ? 1 : -1) * (120 + i * 30) * go}deg) scale(${1 + go * 1.5})` }}>
          {letter}
        </span>
      ))}
    </>
  )
}
