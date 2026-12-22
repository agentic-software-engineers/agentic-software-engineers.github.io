"use client"

import dynamic from "next/dynamic"

/** The screen map, drawn in the browser only, as its canvas measures the window. */
export const ScreenMapLazy = dynamic(() => import("@/components/screen-map").then((m) => m.ScreenMap), { ssr: false })
