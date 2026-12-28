/**
 * Where a product's docs open: the page that introduces the product, at the top of its docs or inside the folder group
 * that gathers its own pages.
 */
import { existsSync, globSync } from "node:fs"
import { flattenTree } from "fumadocs-core/page-tree"

/**
 * The file of the page that introduces the product whose docs sit in the given folder, when it has one.
 * @param {string} docs The folder of the product's docs.
 * @returns {string | undefined}
 */
export const introFile = (docs) => [`${docs}/index.mdx`, ...globSync(`${docs}/(*)/index.mdx`).sort()].find((file) => existsSync(file))

/**
 * The page a product's folder in the docs tree opens at: its own page, or else the first page it holds.
 * @param {import("fumadocs-core/page-tree").Folder} folder The product's folder.
 * @returns {import("fumadocs-core/page-tree").Item | undefined}
 */
export const firstPage = (folder) => folder.index ?? flattenTree(folder.children)[0]
