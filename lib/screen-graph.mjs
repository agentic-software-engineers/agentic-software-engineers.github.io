/**
 * The screen map's graph, read from the menu o3s publishes in docs/menu.json: every dialog of one home as a screen,
 * every command it ends in as a command node, every answer forward as an edge and every way back as a return.
 */
import { readFileSync } from "node:fs"

/** The home the map shows, the one the recordings use. */
export const home = "running"

/** A file name for a screen id, kept apart from every other id by the check. */
export const fileOf = (id) => id.replace(/<([^>]+)>/g, "$1-any").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "")

/** The group a node belongs to, the first step of its id. */
const groupOf = (id) => id.split("/")[0]

/**
 * The graph of one home. Answers from the same node to the same next node share one edge and list their labels together.
 * @returns {{ screens: Record<string, { title: string, kind: string, group: string, file: string }>, commands: Record<string, { lines: string[], group: string }>, edges: [string, string, string][], returns: [string, string, string][] }}
 */
export function screenGraph(menu = JSON.parse(readFileSync(".products/o3s/docs/menu.json", "utf8"))) {
  const states = menu.states[home]
  const screens = {}
  const commands = {}
  const forward = new Map()
  const back = new Map()
  // Sort each node into screens or commands, and each of its answers into forward or back
  for (const [id, node] of Object.entries(states)) {
    // A command node ends the dialog, and every other node is a screen
    if (node.kind === "command") commands[id] = { lines: node.commands, group: groupOf(id) }
    else screens[id] = { title: node.title, kind: node.kind, group: groupOf(id), file: fileOf(id) }
    // Gather the labels of the answers that share a start and an end
    for (const option of node.options) {
      const into = option.back ? back : forward
      const key = `${id}\n${option.next}`
      into.set(key, [...(into.get(key) ?? []), option.label])
    }
  }
  const list = (into) => [...into].map(([key, labels]) => [...key.split("\n"), [...new Set(labels)].join(" · ")])
  return { screens, commands, edges: list(forward), returns: list(back) }
}
