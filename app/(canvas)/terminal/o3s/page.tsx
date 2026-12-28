import { readFileSync } from "node:fs"

import type { Metadata } from "next"

import { O3sTerminalLazy } from "@/components/o3s-terminal-lazy"
import { releaseFile, webFolder } from "@/lib/o3s-web.mjs"
import { pageMetadata } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: "o3s demo",
  description: "A live demo of the o3s menu in the browser, on a home the browser keeps, with nothing to install.",
  path: "/terminal/o3s",
})

/** The o3s menu in a terminal, from the browser build of the release the site pins, at the navbar's content width. */
export default function Page() {
  const release = readFileSync(releaseFile, "utf8").trim()
  return (
    <div className="mx-auto flex size-full max-w-(--fd-layout-width) flex-col gap-4 px-4 pt-6 pb-4">
      <header className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-2xl font-semibold">o3s demo</h1>
        <p className="text-sm text-fd-muted-foreground">A live demo of the o3s menu, running in this tab on a home your browser keeps.</p>
      </header>
      <O3sTerminalLazy folder={webFolder(release)} />
    </div>
  )
}
