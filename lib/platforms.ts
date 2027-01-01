/**
 * The systems the docs write commands for, the first one leading, each with the pattern a visitor's user agent shows
 * when the visitor runs it.
 */
export const platforms = [
  { id: "linux", name: "Linux", agent: "Linux" },
  { id: "macos", name: "macOS", agent: "Macintosh" },
  { id: "windows", name: "Windows", agent: "Windows" },
] as const

export type Platform = (typeof platforms)[number]
