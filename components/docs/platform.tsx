"use client"

import { useId } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "fumadocs-ui/components/ui/popover"

import { available, platforms } from "@/lib/platforms"

const KEY = "platform"
const ids = available.map((platform) => platform.id)

/**
 * Before the page paints, the chosen platform goes onto the page: the saved choice, else the visitor's own system,
 * else the first one. Content for a platform shows while that platform is chosen, and the first platform's content
 * shows until a choice is made.
 */
const choose = `(() => {
  const ids = ${JSON.stringify(ids)}
  let id = null
  try { id = localStorage.getItem(${JSON.stringify(KEY)}) } catch {}
  if (!ids.includes(id)) id = /Mac/.test(navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent) ? "macos" : ids[0]
  if (!ids.includes(id)) id = ids[0]
  document.documentElement.dataset.platform = id
})()`
const shown = [
  "[data-only] { display: none }",
  `html:not([data-platform]) [data-only~="${ids[0]}"] { display: revert }`,
  ...platforms.map((platform) => `html[data-platform="${platform.id}"] [data-only~="${platform.id}"] { display: revert }`),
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

/** The selector at the top of the docs sidebar: its label, the chosen platform, and the list to choose from. */
export function PlatformSelect() {
  const label = useId()
  const choice = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <span id={label} className="px-1 text-xs font-medium text-fd-muted-foreground">
        Platform
      </span>
      <Popover>
        <PopoverTrigger aria-labelledby={`${label} ${choice}`}
          className="flex w-full items-center gap-2 rounded-lg border bg-fd-secondary/50 px-3 py-2 text-start transition-colors hover:bg-fd-accent">
          <span id={choice} className="flex-1">
            {platforms.map((platform) => (
              <span key={platform.id} data-only={platform.id}>
                <span className="block text-sm font-medium">{platform.name}</span>
                <span className="block text-xs text-fd-muted-foreground">{platform.arch}</span>
              </span>
            ))}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-fd-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-(--radix-popover-trigger-width) flex-col bg-fd-popover p-1">
          {platforms.map((platform) =>
            "coming" in platform ? (
              <span key={platform.id} className="flex items-center gap-2 rounded-md px-3 py-2 opacity-50">
                <span className="flex-1">
                  <span className="block text-sm font-medium">{platform.name}</span>
                  <span className="block text-xs text-fd-muted-foreground">{platform.arch}</span>
                </span>
                <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium">Coming soon</span>
              </span>
            ) : (
              <PopoverClose key={platform.id} onClick={() => select(platform.id)}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-start hover:bg-fd-accent">
                <span className="flex-1">
                  <span className="block text-sm font-medium">{platform.name}</span>
                  <span className="block text-xs text-fd-muted-foreground">{platform.arch}</span>
                </span>
                <Check data-only={platform.id} className="size-4 text-fd-primary" />
              </PopoverClose>
            ),
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}
