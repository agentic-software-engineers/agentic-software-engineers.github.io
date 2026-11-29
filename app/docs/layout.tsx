import { DocsLayout } from "fumadocs-ui/layouts/docs"

import { baseOptions } from "@/lib/layout.shared"
import { source } from "@/lib/source"

// the docs: the shared navbar with a product switcher, the overview reachable from every product
export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <DocsLayout tree={source.getPageTree()} {...baseOptions()} links={[{ text: "Overview", url: "/docs" }]}>
      {children}
    </DocsLayout>
  )
}
