import type { Metadata } from "next"

import { ArchitectureLazy } from "@/components/architecture-lazy"
import { pageMetadata } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: "o3s architecture",
  description: "The parts of o3s, how they reach each other and where they run, from the system's context down to its deployments.",
  path: "/architecture/o3s",
})

/** The o3s architecture on one page, with each view at its own hash and the first view C4 reads where none is named. */
export default function Page() {
  return <ArchitectureLazy />
}
