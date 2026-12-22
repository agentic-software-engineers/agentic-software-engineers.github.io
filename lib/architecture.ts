import views from "@/.architecture/views.json"

/** The views of the o3s architecture in the order C4 reads them, from the system's context down to its deployments. */
export const architectureViews: { id: string; title: string }[] = views

/** The address of a view of the o3s architecture. */
export const architecturePage = (id: string) => `/architecture/o3s/${id}`
