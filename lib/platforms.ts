/** The systems the docs write commands for. A coming one is listed and opens once it ships. */
export const platforms = [
  { id: "debian", name: "Debian", arch: "amd64 and arm64" },
  { id: "macos", name: "macOS", arch: "amd64 and arm64" },
  { id: "windows", name: "Windows", arch: "amd64 and arm64", coming: true },
] as const

export type Platform = (typeof platforms)[number]
export const available = platforms.filter((platform) => !("coming" in platform))
