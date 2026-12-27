import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { source } from "@/lib/source"

const org = "agentic-software-engineers"
/** Each project ships in its own container, numbered like real ones (ISO 6346) under our owner code ASEU. */
const projects = [
  { name: "Open Secure Software Suite", repo: "o3s", serial: 1 },
  { name: "Dev Container Features", repo: "devcontainer-features", serial: 2 },
  { name: "taperec", repo: "taperec", serial: 3 },
  { name: "Print Station", repo: "print-station", serial: 4 },
]

/** Descriptions come from each repository on GitHub. */
async function description(repo: string) {
  const token = process.env.GITHUB_TOKEN
  const res = await fetch(`https://api.github.com/repos/${org}/${repo}`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  // Fail the build when GitHub answers with an error
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${org}/${repo}`)
  const data: { description: string | null } = await res.json()
  return data.description ?? ""
}

/**
 * The check digit of a container number: letters count from 10 upward, skipping multiples of 11, each
 * character is weighted by 2 to the power of its place, and the sum's remainder by 11 is the digit.
 */
function checkDigit(code: string) {
  const letter = (c: string) => {
    let v = 10
    // Count up from A to the letter, stepping past multiples of 11
    for (let k = 0; k < c.charCodeAt(0) - 65; k++) v += (v + 1) % 11 === 0 ? 2 : 1
    return v
  }
  const sum = [...code].reduce((acc, c, i) => acc + (/[A-Z]/.test(c) ? letter(c) : Number(c)) * 2 ** i, 0)
  return (sum % 11) % 10
}

/**
 * A shipping container with the project's name painted in the middle of its corrugated wall, the roof above and the
 * door end with its locking bars beside it. Its sizes are variables, so the angles fit on every screen.
 */
function Container({ name, serial }: { name: string; serial: number }) {
  const number = String(serial).padStart(6, "0")
  return (
    <div className="relative mt-(--lid) mr-(--end) [--end:34px] [--lid:14px] [--post:9px] [--rail:7px] [--rib:10px] md:[--end:64px] md:[--lid:22px] md:[--post:12px] md:[--rail:9px] md:[--rib:14px]">
      {/* Lean the roof back over the wall, and turn the door end away beside it */}
      <span aria-hidden="true" className="absolute bottom-full left-0 h-(--lid) w-full origin-bottom-left"
        style={{ transform: "skewX(calc(-1 * atan2(var(--end), var(--lid))))",
          background: "repeating-linear-gradient(90deg, rgb(0 0 0 / 0.06) 0 3px, transparent 3px var(--rib)), var(--container-roof)" }} />
      <span aria-hidden="true" className="absolute top-0 left-full h-full w-(--end) origin-top-left overflow-hidden bg-(image:--container-door)"
        style={{ transform: "skewY(calc(-1 * atan2(var(--lid), var(--end))))" }}>
        <i className="absolute top-[8%] bottom-[8%] left-1/2 w-0.5 bg-black/35" />
        {[14, 34, 62, 82].map((x) => (
          <i key={x} className="absolute top-[6%] bottom-[6%] w-[3px] rounded-sm bg-(image:--container-bar) after:absolute after:top-[52%] after:-left-0.5 after:h-[3px] after:w-[9px] after:rounded-sm after:bg-(--container-bar-handle)"
            style={{ left: `${x}%` }} />
        ))}
        {[15, 50, 85].flatMap((y) => ["left-0", "right-0"].map((side) => (
          <i key={`${y}-${side}`} className={`absolute h-[7px] w-[5px] bg-(--container-hinge) ${side}`} style={{ top: `${y}%` }} />
        )))}
      </span>

      {/* Frame the side wall with its rails and corner posts, and paint the name and number on it */}
      <div className="relative flex aspect-[12/5] items-center justify-center px-8 text-center text-(--container-ink) md:px-12"
        style={{ background: "var(--ase-tide)" }}>
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-(--rail) bg-(image:--container-rail)" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-(--rail) bg-(image:--container-rail)" />
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-(--post) bg-(image:--container-post)" />
        <span aria-hidden="true" className="absolute inset-y-0 right-0 w-(--post) bg-(image:--container-post)" />
        {["top-0 left-0", "top-0 right-0", "bottom-0 left-0", "bottom-0 right-0"].map((at) => (
          <span key={at} aria-hidden="true"
            className={`absolute z-10 h-[calc(var(--rail)+6px)] w-[calc(var(--post)+4px)] rounded-xs bg-(--container-casting) after:absolute after:top-1/2 after:left-1/2 after:h-[34%] after:w-[46%] after:-translate-1/2 after:rounded-full after:bg-(--container-casting-hole) ${at}`} />
        ))}
        {/* Paint the container number with its check digit in a box, as on real ones */}
        <span aria-hidden="true" className="absolute top-[calc(var(--rail)+8px)] right-[calc(var(--post)+34px)] font-mono text-[10px] font-semibold tracking-[0.08em] text-(--container-ink)/55 md:text-xs">
          ASEU {number}
          <b className="ml-1 border-[1.5px] border-(--container-ink)/55 px-1 font-semibold">{checkDigit(`ASEU${number}`)}</b>
        </span>
        {/* Fill the wall with the name in bold capitals like a carrier's brand, its lines balanced in length */}
        <span className="relative font-(family-name:--font-container) text-[30px] leading-[1.05] font-bold text-balance uppercase md:text-[40px]">{name}</span>
        {/* Lay the corrugation over the wall and everything painted on it, so the paint follows the ribs */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-(--post) inset-y-(--rail)"
          style={{ background: "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.16) 0 calc(var(--rib) * .45), rgb(0 0 0 / 0.1) calc(var(--rib) * .45) calc(var(--rib) * .6), transparent calc(var(--rib) * .6) var(--rib))" }} />
      </div>
    </div>
  )
}

/** Each project's docs, which its container leads to. */
function docs(repo: string) {
  const page = source.getPage([repo])
  // Require a docs page for every project
  if (!page) throw new Error(`docs for ${org}/${repo} are missing under /docs/${repo}`)
  return page.url
}

export async function Projects() {
  const items = await Promise.all(projects.map(async (p) => ({ ...p, href: docs(p.repo), description: await description(p.repo) })))
  return (
    <section id="projects" className="mx-auto w-full max-w-(--fd-layout-width) px-4 py-24">
      <h2 className="text-3xl font-semibold tracking-tight">Projects</h2>
      <div className="mt-12 grid gap-x-24 gap-y-14 lg:grid-cols-2">
        {items.map((project) => (
          <Link key={project.name} href={project.href}
            className="group block rounded-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            <div className="transition-transform duration-200 group-hover:-translate-y-0.5">
              <Container name={project.name} serial={project.serial} />
            </div>
            {/* Describe the project under its container, keeping the arrow with the last word */}
            <p className="mt-5 max-w-[34em] text-base leading-relaxed text-muted-foreground">
              {project.description.split(" ").slice(0, -1).join(" ")}{" "}
              <span className="whitespace-nowrap">
                {project.description.split(" ").at(-1)}
                <ArrowRight aria-hidden="true" className="ml-1 inline size-4 -translate-y-px align-middle text-foreground" />
              </span>
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
