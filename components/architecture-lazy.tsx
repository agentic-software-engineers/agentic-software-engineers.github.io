"use client"

import dynamic from "next/dynamic"

/** The architecture, drawn in the browser only, as its canvas measures the window. */
export const ArchitectureLazy = dynamic(() => import("@/components/architecture").then((m) => m.Architecture), { ssr: false })
