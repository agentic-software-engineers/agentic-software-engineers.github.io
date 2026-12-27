"use client"

import "@xyflow/react/dist/style.css"

import dynamic from "next/dynamic"

/** The screen map, drawn in the browser only, as its canvas measures the window. Its styles ship with the page, so the
    page lays out with them from its first frame. */
export const ScreenMapLazy = dynamic(() => import("@/components/screen-map").then((m) => m.ScreenMap), { ssr: false })
