import type { Metadata } from "next"

import squareCard from "@/app/previews/ase-square.png"
import { pageMetadata, preview, previewImage, site } from "@/lib/site"

const page = pageMetadata({ title: "Preview test", description: "A page to try a link preview with a second, square picture.", path: "/preview-test" })

/* The page's preview: the large card first, then the square card, with the large card alone for X */
export const metadata: Metadata = {
  ...page,
  openGraph: { ...page.openGraph, images: [...preview.images, previewImage(squareCard, `The ship mark of ${site.name}`)] },
  twitter: { images: preview.images },
  robots: { index: false },
}

/** A page to try the square card in messengers, outside the sitemap and search. */
export default function PreviewTestPage() {
  return (
    <div className="prose mx-auto w-full max-w-3xl px-4 py-16">
      <h1>Preview test</h1>
      <p>This page tries a link preview with the large card first and a square card second.</p>
    </div>
  )
}
