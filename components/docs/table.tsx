import defaultMdxComponents from "fumadocs-ui/mdx"
import { Children, cloneElement, type ComponentProps, isValidElement, type ReactElement, type ReactNode } from "react"

import { CompareTable, type Row } from "@/components/docs/compare-table"
import { markOf, marks } from "@/components/docs/marks"

type Element = ReactElement<{ children?: ReactNode }>

// the elements among a node's children, in order
const elements = (node: ReactNode) => Children.toArray(node).filter(isValidElement) as Element[]

// the words a node shows, for naming a column or a group
function text(node: ReactNode): string {
  // words and numbers read as they stand
  if (typeof node === "string" || typeof node === "number") return String(node)
  // a list reads as its items joined
  if (Array.isArray(node)) return node.map(text).join("")
  return isValidElement<{ children?: ReactNode }>(node) ? text(node.props.children) : ""
}

// a markdown table. One whose top-left cell is empty compares things side by side: it comes with a choice of the
// columns to show, and a row holding only its label heads the rows below it as a group. Other tables render as
// Fumadocs renders them.
export function Table(props: ComponentProps<"table">) {
  const [head, body] = elements(props.children)
  const header = elements(elements(head?.props.children)[0]?.props.children)
  // a comparison starts with an empty top-left cell, and every other table keeps the Fumadocs table
  if (header.length < 2 || text(header[0]) !== "") return <defaultMdxComponents.table {...props} />
  const used = new Set<string>()
  // a cell holding only a mark shows its icon, named for screen readers
  const marked = (cell: Element) => {
    const mark = markOf(text(cell))
    // a cell of text stays as written
    if (!mark) return cell
    used.add(mark.symbol)
    return cloneElement(cell, undefined, <span role="img" aria-label={mark.name} className="inline-flex justify-self-center">{mark.icon}</span>)
  }
  const rows = elements(body?.props.children).map((row): Row => {
    const cells = elements(row.props.children)
    return cells.slice(1).every((cell) => text(cell).trim() === "") ? { group: text(cells[0]) } : { cells: cells.map(marked) }
  })
  // the marks the table uses, in their own order, to explain them below it
  const legend = marks.filter((mark) => used.has(mark.symbol)).map(({ name, icon }) => ({ name, icon }))
  return <CompareTable names={header.slice(1).map(text)} header={header} rows={rows} legend={legend} />
}
