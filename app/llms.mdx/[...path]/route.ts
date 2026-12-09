import { docsLlms } from "@/lib/source"

export const revalidate = false
/** The routes are exactly the files built here, and any other path answers 404. */
export const dynamicParams = false

export async function GET(_req: Request, { params }: RouteContext<"/llms.mdx/[...path]">) {
  const { path } = await params
  return (await docsLlms.serve(`/${path.join("/")}`)) ?? new Response(null, { status: 404 })
}

export async function generateStaticParams() {
  const params: { path: string[] }[] = []
  // Take every file the docs serve
  for (const file of await docsLlms.files()) {
    // Route each file but /llms.txt and /llms-full.txt, which have routes of their own
    if (!/^\/llms(-full)?\.txt$/.test(file)) params.push({ path: decodeURI(file).slice(1).split("/") })
  }
  return params
}
