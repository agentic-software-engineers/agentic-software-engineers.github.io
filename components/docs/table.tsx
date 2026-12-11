import defaultMdxComponents from "fumadocs-ui/mdx"
import { Children, type ComponentProps, isValidElement, type ReactElement, type ReactNode } from "react"

import { CompareTable, type Row } from "@/components/docs/compare-table"

type Element = ReactElement<{ children?: ReactNode }>

// the elements among a node's children, in order
const elements = (node: ReactNode) => Children.toArray(node).filter(isValidElement) as Element[]

// the words a node shows, for naming a column or a group
function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(text).join("")
  return isValidElement<{ children?: ReactNode }>(node) ? text(node.props.children) : ""
}

// a markdown table. One whose top-left cell is empty compares things side by side: it comes with a choice of the
// columns to show, and a row holding only its label heads the rows below it as a group. Other tables render as
// Fumadocs renders them.
export function Table(props: ComponentProps<"table">) {
  const [head, body] = elements(props.children)
  const header = elements(elements(head?.props.children)[0]?.props.children)
  if (header.length < 2 || text(header[0]) !== "") return <defaultMdxComponents.table {...props} />
  const rows = elements(body?.props.children).map((row): Row => {
    const cells = elements(row.props.children)
    return cells.slice(1).every((cell) => text(cell).trim() === "") ? { group: text(cells[0]) } : { cells }
  })
  return <CompareTable names={header.slice(1).map(text)} header={header} rows={rows} />
}
