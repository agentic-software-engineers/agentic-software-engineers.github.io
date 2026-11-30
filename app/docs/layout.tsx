import { DocsLayout } from "fumadocs-ui/layouts/notebook"

import { baseOptions } from "@/lib/layout.shared"
import { source } from "@/lib/source"

// the docs: the shared navbar on top, and every product with its pages in the sidebar below it
export default function Layout({ children }: LayoutProps<"/docs">) {
  const base = baseOptions()
  return (
    <DocsLayout tree={source.getPageTree()} {...base} nav={{ ...base.nav, mode: "top" }} tabs={false}>
      {children}
    </DocsLayout>
  )
}
