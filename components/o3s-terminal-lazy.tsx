"use client"

import "@xterm/xterm/css/xterm.css"

import dynamic from "next/dynamic"

/** The o3s terminal, run in the browser only, as it measures its window and runs the browser build. Its styles ship
    with the page, so the page lays out with them from its first frame. */
export const O3sTerminalLazy = dynamic(() => import("@/components/o3s-terminal").then((m) => m.O3sTerminal), { ssr: false })
