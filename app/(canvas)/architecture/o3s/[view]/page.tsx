import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ArchitectureLazy } from "@/components/architecture-lazy"
import { architectureViews } from "@/lib/architecture"
import { pageMetadata } from "@/lib/site"

export function generateStaticParams() {
  return architectureViews.map(({ id }) => ({ view: id }))
}

export async function generateMetadata(props: PageProps<"/architecture/o3s/[view]">): Promise<Metadata> {
  const { view: id } = await props.params
  const view = architectureViews.find((each) => each.id === id)
  // Answer an unknown view's address with the not-found page
  if (!view) notFound()
  return pageMetadata({
    title: `${view.title} · o3s architecture`,
    description: `The ${view.title} of the o3s architecture.`,
    path: `/architecture/o3s/${view.id}`,
  })
}

/** One view of the o3s architecture at its own address. */
export default async function Page(props: PageProps<"/architecture/o3s/[view]">) {
  const { view } = await props.params
  // Answer an unknown view's address with the not-found page
  if (!architectureViews.some(({ id }) => id === view)) notFound()
  return <ArchitectureLazy view={view} />
}
