import defaultMdxComponents from "fumadocs-ui/mdx"
import type { MDXComponents } from "mdx/types"

import { Platform, PlatformName } from "@/components/docs/platform"
import { Products } from "@/components/docs/products"

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Platform,
    PlatformName,
    Products,
    ...components,
  } satisfies MDXComponents
}

export const useMDXComponents = getMDXComponents

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>
}
