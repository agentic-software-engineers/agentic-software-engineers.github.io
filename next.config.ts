import type { NextConfig } from "next"
import { createMDX } from "fumadocs-mdx/next"

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // Videos the docs import ship as files of their own, and the import names their address
  turbopack: { rules: { "*.mp4": { type: "asset" } } },
}

// MDX for the docs under /docs
export default createMDX()(nextConfig)
