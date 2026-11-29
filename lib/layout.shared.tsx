import Image from "next/image"
import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

import { site } from "@/lib/site"

// what the landing page and the docs share: the logo leading home and the GitHub link. Each layout adds its own links.
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <Image src="/logo.svg" alt="" width={24} height={24} />
          ASE
        </>
      ),
      // the logo leads back to the landing page
      url: "/",
    },
    githubUrl: site.links.github,
  }
}
