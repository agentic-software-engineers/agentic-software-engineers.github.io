import { expect, test } from "@playwright/test"

import { autoLayout } from "../lib/screen-auto-layout.mjs"
import { clashes, drifts } from "../lib/screen-layout.mjs"
import { menu } from "./fixtures"

type Placed = typeof menu.placed

/** The example hand layout with the given nodes left unplaced, along with the labels and routes of their lines. */
function without(ids: string[]): Placed {
  const kept = <T,>(entries: Record<string, T>, keep: (id: string) => boolean) => Object.fromEntries(Object.entries(entries).filter(([id]) => keep(id)))
  const free = (line: string) => !line.split("->").some((end) => ids.includes(end))
  return {
    nodes: kept(menu.placed.nodes, (id) => !ids.includes(id)),
    labels: kept(menu.placed.labels, free),
    routes: kept(menu.placed.routes, free),
  } as Placed
}

/** A layout as a hand layout would commit it. */
const saved = ({ nodes, labels, routes }: Awaited<ReturnType<typeof autoLayout>>) => ({ nodes, labels, routes })

// A map placed whole keeps every committed position, label and route as committed.
test("a placed map keeps its hand layout", async () => {
  const layout = await autoLayout(menu.graph, menu.size, menu.placed)

  expect(saved(layout)).toEqual(menu.placed)
})

// An unplaced node takes a place of its own below the placed map, and every placed node keeps its committed position.
test("an unplaced node takes a place of its own", async () => {
  const placed = without(["beta/one"])

  const layout = await autoLayout(menu.graph, menu.size, placed)

  const bottom = Math.max(...layout.areas.filter(({ part }) => part === "placed").map(({ y, height }) => y + height))
  expect(layout.nodes["beta/one"].y).toBeGreaterThanOrEqual(bottom + 160)
  expect(layout.nodes).toMatchObject(placed.nodes)
})

// The lines of an unplaced node run from the node they leave to the node they reach, clear of every other node, each
// with its label.
test("the lines of an unplaced node are routed and labelled", async () => {
  const layout = await autoLayout(menu.graph, menu.size, without(["alpha/done"]))

  expect(Object.keys(layout.routes).sort()).toEqual(Object.keys(menu.placed.routes).sort())
  expect(Object.keys(layout.labels).sort()).toEqual(Object.keys(menu.placed.labels).sort())
  expect(clashes(menu.graph, menu.size, layout)).toEqual([])
})

// A group with no placed node takes an area of its own, clear of the placed areas and nodes.
test("an unplaced group takes an area of its own", async () => {
  const layout = await autoLayout(menu.graph, menu.size, without(["beta", "beta/one"]))

  expect(layout.areas.map(({ group, part }) => `${group} ${part}`)).toEqual(["alpha placed", "beta laid out"])
  expect(clashes(menu.graph, menu.size, layout)).toEqual([])
})

// A map with no hand layout is laid out whole, clear of overlaps.
test("a map with no hand layout is laid out whole", async () => {
  const layout = await autoLayout(menu.graph, menu.size, { nodes: {}, labels: {}, routes: {} })

  expect(Object.keys(layout.nodes).sort()).toEqual(Object.keys(menu.size).sort())
  expect(clashes(menu.graph, menu.size, layout)).toEqual([])
})

// The layout comes out the same on every run, so the built map holds still.
test("the layout is the same on every run", async () => {
  const placed = without(["beta/one", "alpha/done"])

  const [first, second] = [await autoLayout(menu.graph, menu.size, placed), await autoLayout(menu.graph, menu.size, placed)]

  expect(second).toEqual(first)
})

// A node without a committed position is no drift.
test("an unplaced node is no drift", () => {
  const problems = drifts(menu.graph, menu.size, without(["beta/one", "alpha/done"]))

  expect(problems).toEqual([])
})

// A committed position of a node the menu no longer has is drift.
test("a position of a removed node is drift", () => {
  const placed = { ...menu.placed, nodes: { ...menu.placed.nodes, gamma: { x: 2000, y: 0 } } }

  const problems = drifts(menu.graph, menu.size, placed)

  expect(problems).toEqual(["gamma is placed but the menu no longer has it"])
})

// A committed route that no longer meets its node, as the node changed its size, is drift.
test("a route off its resized node is drift", () => {
  const size = { ...menu.size, alpha: { width: 200, height: 60 } }

  const problems = drifts(menu.graph, size, menu.placed)

  expect(problems).toEqual(["the line alpha->main starts or ends off its nodes"])
})

// A committed label of a line with an unplaced end is drift, as its line is laid out anew.
test("a label of a line with an unplaced end is drift", () => {
  const placed = { ...without(["beta/one"]), labels: menu.placed.labels }

  const problems = drifts(menu.graph, menu.size, placed)

  expect(problems).toEqual(["the label beta->beta/one belongs to a line with an unplaced end"])
})
