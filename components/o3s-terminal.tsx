"use client"

import { Window } from "@agentic-software-engineers/elements/components"
import { FitAddon } from "@xterm/addon-fit"
import { type ITheme, Terminal } from "@xterm/xterm"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { loadList, manifestFile } from "@/lib/o3s-web.mjs"

/** A run of the o3s menu on the page's terminal, as the browser build's API hands it back. */
interface Session {
  input(text: string): Promise<void>
  resize(cols: number, rows: number): Error | null
  done: Promise<void>
}

/** The API the browser build offers once it runs. */
interface O3s {
  start(options: { cols: number; rows: number; write(bytes: Uint8Array): void }): Session
}

/** The module of the browser build that mounts the page's files and starts the build. */
interface Module {
  run(fs: unknown, wasm: string): Promise<O3s>
}

/** Where the terminal stands: loading the build, running the menu, closed by the user, or failed with its reason. */
type State = { kind: "loading" } | { kind: "running" } | { kind: "closed" } | { kind: "failed"; reason: string }

/** The store in the browser's IndexedDB that keeps the home, the one o3s's own tests of the build keep it in. */
const store = "o3s"

/** The keys the menu moves by, which a touch screen's own keyboard lacks, each with the bytes a keyboard sends for it. */
const touchKeys = [
  { label: "↑", name: "Up", bytes: "\x1b[A" },
  { label: "↓", name: "Down", bytes: "\x1b[B" },
  { label: "enter", name: "Enter", bytes: "\r" },
  { label: "esc", name: "Escape", bytes: "\x1b" },
]

/** Keeps the focus where it stands as a key of the row is pressed, so the terminal keeps it and no keyboard opens. */
const keepFocus = (event: { preventDefault(): void }) => event.preventDefault()

/* The build runs once a page load, since it takes the page's globals, and the terminal with the menu on it outlives a
   visit to another page of the site, so a return finds the menu as it was left. */
let build: Promise<O3s> | undefined
let terminal: { term: Terminal; fit: FitAddon } | undefined
let session: Session | undefined

/** Runs a classic script of the build, which sets its globals once it ran. */
function script(src: string) {
  return new Promise<void>((loaded, failed) => {
    const element = document.createElement("script")
    element.src = src
    element.onload = () => loaded()
    element.onerror = () => failed(new Error(`${src} failed to load`))
    document.head.append(element)
  })
}

/** Loads the browser build from the folder the site serves it in, on a home kept in the browser's IndexedDB. */
async function load(folder: string) {
  const answer = await fetch(`${folder}/${manifestFile}`)
  // Name a manifest the site fails to serve
  if (!answer.ok) throw new Error(`${manifestFile} answers ${answer.status}`)
  const [loader, module, wasm] = loadList(await answer.json())
  await script(`${folder}/${loader}`)
  const { run }: Module = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${folder}/${module}`)
  const { configure, fs } = await import("@zenfs/core")
  const { IndexedDB } = await import("@zenfs/dom")
  await configure({ mounts: { "/": { backend: IndexedDB, storeName: store } } })
  return run(fs, `${folder}/${wasm}`)
}

/** The terminal's colours, read from the site's theme: the text, the page and the 16 named colours by index. */
function theme(element: Element): ITheme {
  const style = getComputedStyle(element)
  const color = (name: string) => style.getPropertyValue(`--ase-terminal-${name}`).trim()
  const names = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"] as const
  const named: ITheme = {}
  // Give each of the 8 colours its normal and its bright shade
  for (const [index, name] of names.entries()) {
    named[name] = color(String(index))
    named[`bright${name[0].toUpperCase()}${name.slice(1)}` as keyof ITheme] = color(String(index + 8)) as never
  }
  const foreground = color("foreground")
  return { ...named, foreground, background: color("background"), cursor: foreground, cursorAccent: color("background"), selectionBackground: style.getPropertyValue("--ase-line").trim() }
}

/** The one terminal of the page, drawn in the site's code font and colours, made on the first visit. */
async function terminalFor(host: HTMLElement) {
  // Make the terminal once, in the font the host's text is set in once that font is ready
  if (!terminal) {
    const style = getComputedStyle(host)
    await document.fonts.load(`${style.fontSize} ${style.fontFamily}`)
    const term = new Terminal({
      // The terminal starts each new line at its first column, as the build's line endings ask of it
      convertEol: true,
      cursorBlink: false,
      fontFamily: style.fontFamily,
      fontSize: parseFloat(style.fontSize),
      theme: theme(host),
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    // Hand the running menu each key the user types and each new size of the terminal
    term.onData((text) => void session?.input(text))
    term.onResize(({ cols, rows }) => session?.resize(cols, rows))
    terminal = { term, fit }
  }
  return terminal
}

/** Starts the menu on the terminal, writing what it draws there and handing it what the user types. */
function start(o3s: O3s, term: Terminal) {
  term.reset()
  const started = o3s.start({ cols: term.cols, rows: term.rows, write: (bytes) => term.write(bytes) })
  session = started
  return started
}

/**
 * The o3s menu in a window of the site's style, run in this tab from the browser build in the folder given, which the
 * site pins to one release. The menu keeps its home in the browser, and a user who leaves it may start it again.
 */
export function O3sTerminal({ folder }: { folder: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<State>({ kind: "loading" })

  /** Follows a run of the menu until the user leaves it or it fails. */
  const follow = useCallback((running: Session) => {
    setState({ kind: "running" })
    running.done
      .then(
        () => setState({ kind: "closed" }),
        (error: Error) => setState({ kind: "failed", reason: error.message }),
      )
      .finally(() => (session = undefined))
  }, [])

  useEffect(() => {
    const element = host.current!
    let gone = false
    const resized = new ResizeObserver(() => terminal?.fit.fit())
    const themed = new MutationObserver(() => {
      // Repaint the terminal in the colours of the theme the page switched to
      if (terminal) terminal.term.options.theme = theme(element)
    })
    ;(async () => {
      const { term, fit } = await terminalFor(element)
      // Leave a page the user left while the font loaded
      if (gone) return
      // Open the terminal on its first visit, and move it with the menu on it to the page of a later one
      if (term.element) element.append(term.element)
      else term.open(element)
      term.options.theme = theme(element)
      fit.fit()
      resized.observe(element)
      themed.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
      term.focus()
      build ??= load(folder)
      const o3s = await build
      // Leave a page the user left while the build loaded
      if (gone) return
      follow(session ?? start(o3s, term))
    })().catch((error: Error) => {
      build = undefined
      // Name the reason on a page the user still shows
      if (!gone) setState({ kind: "failed", reason: error.message })
    })
    return () => {
      gone = true
      resized.disconnect()
      themed.disconnect()
    }
  }, [folder, follow])

  /** Starts the menu again on the terminal after the user left it. */
  const again = async () => {
    const o3s = await build!
    follow(start(o3s, terminal!.term))
    terminal!.term.focus()
  }

  return (
    <div data-terminal={state.kind} className="flex min-h-0 flex-1 flex-col gap-3">
      <Window title="o3s" className="min-h-0 flex-1">
        <div className="size-full p-3">
          <div ref={host} className="size-full font-mono text-sm" />
        </div>
      </Window>
      {/* A touch screen gets a row of the keys the menu moves by, under the terminal they type into */}
      <div role="group" aria-label="Keys" className="hidden justify-center gap-2 pointer-coarse:flex">
        {touchKeys.map(({ label, name, bytes }) => (
          <Button
            key={name}
            variant="outline"
            size="sm"
            aria-label={name}
            tabIndex={-1}
            className="min-w-12 font-mono"
            onPointerDown={keepFocus}
            onMouseDown={keepFocus}
            onClick={() => void session?.input(bytes)}
          >
            {label}
          </Button>
        ))}
      </div>
      {/* The line below the window names a loading or a stopped menu, and offers a new start once the user left it */}
      <div role="status" className="flex min-h-9 items-center justify-center gap-3 text-center text-sm text-fd-muted-foreground">
        {state.kind === "loading" && "Loading the o3s menu"}
        {state.kind === "failed" && `The o3s menu stopped: ${state.reason}`}
        {state.kind === "closed" && (
          <>
            You left the o3s menu.
            <Button size="sm" onClick={again}>
              Start again
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
