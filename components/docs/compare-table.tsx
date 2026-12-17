"use client"

import { Check, ChevronsUpDown, Columns3 } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "fumadocs-ui/components/ui/popover"
import { Fragment, type ReactElement, useState, useSyncExternalStore } from "react"

// a row of the table: its cells, or the name of the group heading the rows below it
export type Row = { cells: ReactElement[] } | { group: string }

/* The most things a table compares at once: four beside each other, two on phones, so each column keeps room to read */
const phone = "(max-width: 767px)"

function useMost() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(phone)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => (window.matchMedia(phone).matches ? 2 : 4),
    () => 4,
  )
}

// a table that compares things side by side: the row labels, then one column for each thing. A menu above it
// chooses the things to show, up to the most the width holds, starting with the first ones. On phones the menu spans
// the table.
export function CompareTable({ names, header, rows, legend }: {
  names: string[]; header: ReactElement[]; rows: Row[]; legend: { name: string; icon: ReactElement }[]
}) {
  const most = useMost()
  const [chosen, setChosen] = useState<boolean[] | null>(null)
  // the things chosen, kept to the first ones within the most the width holds
  const shown = (chosen ?? names.map(() => true)).reduce<boolean[]>((kept, on) => [...kept, on && kept.filter(Boolean).length < most], [])
  const count = shown.filter(Boolean).length
  // the label column, and each thing chosen
  const cells = (row: ReactElement[]) => row.filter((_, i) => i === 0 || shown[i - 1]).map((cell, i) => <Fragment key={i}>{cell}</Fragment>)
  const grouped = rows.some((row) => "group" in row)
  const toggle = (i: number) => setChosen(shown.map((on, k) => (k === i ? !on : on)))

  return (
    <div className="my-6">
      <div className="mb-3 flex justify-end">
        <Popover>
          <PopoverTrigger className="flex items-center gap-2 rounded-lg border bg-fd-secondary/50 px-3 py-2 text-sm font-medium transition-colors hover:bg-fd-accent data-[state=open]:border-fd-primary max-md:w-full">
            <Columns3 className="size-4 text-fd-muted-foreground" />
            Columns
            <span className="ms-auto ps-2 text-xs font-normal text-fd-muted-foreground">
              {count} of {names.length}
            </span>
            <ChevronsUpDown className="size-4 text-fd-muted-foreground" />
          </PopoverTrigger>
          <PopoverContent align="end" className="flex min-w-(--radix-popover-trigger-width) flex-col bg-fd-popover p-1">
            {names.map((name, i) => (
              // the last thing shown stays, so the table always compares something, and others join while fewer than the
              // most are shown
              <button key={name} type="button" role="checkbox" aria-checked={shown[i]} disabled={shown[i] ? count === 1 : count === most}
                onClick={() => toggle(i)}
                className="group flex items-center gap-2.5 rounded-md px-3 py-2 text-start hover:bg-fd-accent disabled:opacity-50 disabled:hover:bg-transparent">
                <span className="flex size-4 shrink-0 items-center justify-center rounded border group-aria-checked:border-fd-primary group-aria-checked:bg-fd-primary">
                  <Check className="hidden size-full text-fd-primary-foreground group-aria-checked:block" strokeWidth={3} />
                </span>
                {name}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>
      <div className="prose-no-margin relative overflow-auto" tabIndex={0}>
        {/* a grid whose columns share the width alike, each as tall as its row's content. A group's name spans the
            row above its rows, which step in under it. */}
        <table className="grid w-full *:contents [&_:is(th,td)]:grid [&_:is(th,td)]:content-center [&_tr]:contents"
          style={{ gridTemplateColumns: `repeat(${count + 1}, minmax(7rem, 1fr))` }}>
          <thead>
            <tr>{cells(header)}</tr>
          </thead>
          <tbody className={grouped ? "[&_tr:not([data-group])>td:first-child]:ps-5" : undefined}>
            {rows.map((row, r) =>
              "group" in row ? (
                <tr key={r} data-group="">
                  <td colSpan={count + 1} className="col-span-full bg-fd-muted/50 py-1.5 text-start text-xs font-semibold tracking-wider text-fd-muted-foreground uppercase">
                    {row.group}
                  </td>
                </tr>
              ) : (
                <tr key={r}>{cells(row.cells)}</tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      {/* what each mark in the table means */}
      {legend.length > 0 && (
        <ul className="not-prose mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-fd-muted-foreground">
          {legend.map(({ name, icon }) => (
            <li key={name} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-flex">{icon}</span>
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
