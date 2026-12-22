import type { Metadata } from "next"

import { ArchitectureLazy } from "@/components/architecture-lazy"
import { architectureViews } from "@/lib/architecture-views"

export const metadata: Metadata = {
  title: "o3s architecture",
  description: "The parts of o3s, how they reach each other and where they run, from the system's context down to its deployments.",
}

/** The o3s architecture, opening at the first view C4 reads. */
export default function Page() {
  return <ArchitectureLazy view={architectureViews[0].id} />
}
