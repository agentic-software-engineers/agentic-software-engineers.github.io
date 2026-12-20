import type { Metadata } from "next"

import { ScreenMapLazy } from "@/components/screen-map-lazy"
import { screenMap } from "@/lib/screen-map"

export const metadata: Metadata = {
  title: "o3s screens",
  description: "Every screen of the o3s menu on one map, joined by the answers that lead from one to the next.",
}

/** The whole o3s menu as one map of its screens. */
export default function Page() {
  return <ScreenMapLazy map={screenMap()} />
}
