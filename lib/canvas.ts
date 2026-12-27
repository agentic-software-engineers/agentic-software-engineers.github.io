import { getViewportForBounds, type Rect } from "@xyflow/react"

/** The room a fitted view keeps clear around a canvas's content, in xyflow's terms for fitView's padding. */
export type Room = Parameters<typeof getViewportForBounds>[5]

/* xyflow's own smallest zoom, which a canvas keeps while its whole content fits at it */
const least = 0.5

/**
 * The smallest zoom a canvas allows: xyflow's own, or the zoom that fits the whole content into the window clear of the
 * room when that is less, so a fitted view always shows all of it. The zoom comes from xyflow's own fitting.
 */
export function floor(content: Rect, width: number, height: number, room: Room) {
  const { zoom } = getViewportForBounds(content, width, height, 0, least, room)
  // A window with no room left inside the room kept clear, as one still unmeasured, keeps xyflow's own smallest zoom
  if (!(zoom > 0)) return least
  return zoom
}
