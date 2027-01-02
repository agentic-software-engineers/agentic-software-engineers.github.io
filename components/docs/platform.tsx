"use client"

import { useSyncExternalStore } from "react"

import { platforms } from "@/lib/platforms"

const KEY = "platform"
const ids = platforms.map((platform) => platform.id)
/* Each platform by the pattern its visitors' user agent shows, phones and tablets left to the leading platform */
const agents = platforms.map((platform) => [platform.id, platform.agent])

/**
 * Before the page paints, the chosen platform goes onto the page: the saved choice, else the visitor's own system,
 * else the first one. Content for a platform shows while that platform is chosen, and its tab is marked, and the first
 * platform's content and tab lead until a choice is made.
 */
const choose = `(() => {
  const ids = ${JSON.stringify(ids)}
  let id = null
  try { id = localStorage.getItem(${JSON.stringify(KEY)}) } catch {}
  const agent = navigator.userAgent
  // Guess the reader's platform from their system until a choice is stored, a phone or tablet taking the leading one
  if (!ids.includes(id) && !/Android|iPhone|iPad/.test(agent)) id = (${JSON.stringify(agents)}.find(([, pattern]) => agent.includes(pattern)) ?? [])[0]
  // Hold to the listed platforms, led by the first
  if (!ids.includes(id)) id = ids[0]
  document.documentElement.dataset.platform = id
})()`
const shown = [
  "[data-only] { display: none }",
  `html:not([data-platform]) [data-only~="${ids[0]}"] { display: revert }`,
  ...platforms.map((platform) => `html[data-platform="${platform.id}"] [data-only~="${platform.id}"] { display: revert }`),
  [`html:not([data-platform]) [data-tab="${ids[0]}"]`, ...ids.map((id) => `html[data-platform="${id}"] [data-tab="${id}"]`)].join(", ") +
    " { border-color: var(--color-fd-primary); color: var(--color-fd-foreground) }",
].join("\n")

export function PlatformScript() {
  return (
    <>
      <style>{shown}</style>
      <script dangerouslySetInnerHTML={{ __html: choose }} />
    </>
  )
}

/** A block of content for some platforms, named by their ids. */
export function Platform({ only, children }: { only: string; children: React.ReactNode }) {
  return <div data-only={only}>{children}</div>
}

/** The chosen platform's name, inside a sentence. */
export function PlatformName() {
  return platforms.map((platform) => (
    <span key={platform.id} data-only={platform.id}>
      {platform.name}
    </span>
  ))
}

function select(id: string) {
  document.documentElement.dataset.platform = id
  try {
    localStorage.setItem(KEY, id)
  } catch {}
}

/** Follow the chosen platform on the page, which the script before paint sets and every choice changes. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ["data-platform"] })
  return () => observer.disconnect()
}

/** The tabs under a page's title that choose the platform its commands are written for. */
export function PlatformTabs() {
  const current = useSyncExternalStore(subscribe, () => document.documentElement.dataset.platform, () => undefined)
  return (
    <nav aria-label="Platform" className="flex gap-5 border-b">
      {platforms.map((platform) => (
        <button key={platform.id} type="button" data-tab={platform.id} aria-current={current === platform.id || undefined}
          onClick={() => select(platform.id)}
          className="-mb-px border-b-2 border-transparent py-2 text-sm font-medium text-fd-muted-foreground transition-colors hover:text-fd-foreground">
          {platform.name}
        </button>
      ))}
    </nav>
  )
}
