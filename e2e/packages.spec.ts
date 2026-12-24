import { readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"

/* Every package npm installs, by its path in node_modules, with its version */
const installed = Object.entries<{ version: string }>(JSON.parse(readFileSync("package-lock.json", "utf8")).packages).map(
  ([path, { version }]) => `${path} ${version}`,
)

// Both canvases and the controls they share run on one copy of @xyflow/react, the one the architecture diagram brings.
test("the canvases share one copy of @xyflow/react", () => {
  const copies = installed.filter((entry) => /(^|\/)node_modules\/@xyflow\/react /.test(entry))

  expect(copies).toHaveLength(1)
})
