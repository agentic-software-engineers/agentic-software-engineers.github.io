"use client"

import { RootProvider } from "fumadocs-ui/provider/next"

import { DocsSearch } from "@/components/docs/search"

/** Theme and search for both sites: dark by default, the docs' static search on every page. */
export function Provider({ children }: { children: React.ReactNode }) {
  return (
    <RootProvider search={{ SearchDialog: DocsSearch }} theme={{ defaultTheme: "dark" }}>
      {children}
    </RootProvider>
  )
}
