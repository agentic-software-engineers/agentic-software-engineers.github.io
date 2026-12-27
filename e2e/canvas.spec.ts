import { expect, test } from "@playwright/test"
import { getViewportForBounds } from "@xyflow/react"

import { floor } from "../lib/canvas"
import { canvas } from "./fixtures"

// A canvas far taller than its window fits whole at its smallest zoom, filling the window between the room at its top
// and its foot.
test("a tall canvas fits whole at its smallest zoom", () => {
  const { content, window } = canvas.tall
  const least = floor(content, window.width, window.height, canvas.room)

  const view = getViewportForBounds(content, window.width, window.height, least, 2, canvas.room)

  expect(content.height * view.zoom).toBeCloseTo(window.height - parseInt(canvas.room.top) - parseInt(canvas.room.bottom))
})

// A canvas smaller than its window keeps xyflow's own smallest zoom.
test("a small canvas keeps the default smallest zoom", () => {
  const { content, window } = canvas.small

  const least = floor(content, window.width, window.height, canvas.room)

  expect(least).toBe(0.5)
})

// A window with no room left inside the room kept clear keeps xyflow's own smallest zoom.
test("a window without room keeps the default smallest zoom", () => {
  const { content, window } = canvas.cramped

  const least = floor(content, window.width, window.height, canvas.room)

  expect(least).toBe(0.5)
})
