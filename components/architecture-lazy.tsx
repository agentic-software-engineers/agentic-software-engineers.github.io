"use client"

import "@likec4/diagram/styles.css"

import dynamic from "next/dynamic"

/** The architecture, drawn in the browser only, as its canvas measures the window. Its styles ship with the page, so the
    page lays out with them from its first frame. */
export const ArchitectureLazy = dynamic(() => import("@/components/architecture").then((m) => m.Architecture), { ssr: false })
