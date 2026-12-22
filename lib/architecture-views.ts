import { readFileSync } from "node:fs"

/** The views of the o3s architecture in the order C4 reads them, from the system's context down to its deployments. */
export const architectureViews: { id: string; title: string }[] = JSON.parse(readFileSync(".architecture/views.json", "utf8"))
