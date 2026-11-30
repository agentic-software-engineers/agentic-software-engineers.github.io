import Image from "next/image"
import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared"

import { site } from "@/lib/site"

// the navbar the landing page and the docs share: the logo leading home, the site's links and GitHub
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
    links: site.nav,
    githubUrl: site.links.github,
  }
}
