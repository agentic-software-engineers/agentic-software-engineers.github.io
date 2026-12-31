import { Card, Cards } from "fumadocs-ui/components/card"

import { firstPage } from "@/lib/intro.mjs"
import { source } from "@/lib/source"

/** One card per product, each a folder at the top of the docs, named and described by them, linked to its introduction. */
export function Products() {
  return (
    <Cards>
      {source.getPageTree().children.flatMap((node) => {
        // Keep the folders, one per product
        if (node.type !== "folder") return []
        const page = firstPage(node)
        return page
          ? [
              <Card key={page.url} title={node.name} href={page.url}>
                {node.description}
              </Card>,
            ]
          : []
      })}
    </Cards>
  )
}
