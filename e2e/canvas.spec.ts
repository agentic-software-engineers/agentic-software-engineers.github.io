import { expect, test } from "@playwright/test"
import { getViewportForBounds } from "@xyflow/react"

import { floor } from "../lib/canvas"
import { canvas } from "./fixtures"

// A canvas far taller than its window fits whole at its smallest zoom, clear of the room at its top and its foot.
test("a tall canvas fits whole at its smallest zoom", () => {
  const { content, window } = canvas.tall
  const least = floor(content, window.width, window.height, canvas.room)

  const view = getViewportForBounds(content, window.width, window.height, least, 2, canvas.room)

  expect(view.y + content.y * view.zoom).toBeGreaterThanOrEqual(parseInt(canvas.room.top))
  expect(view.y + (content.y + content.height) * view.zoom).toBeLessThanOrEqual(window.height - parseInt(canvas.room.bottom))
})

// A canvas smaller than its window keeps xyflow's own smallest zoom.
test("a small canvas keeps the default smallest zoom", () => {
  const { content, window } = canvas.small

  const least = floor(content, window.width, window.height, canvas.room)

  expect(least).toBe(0.5)
})
