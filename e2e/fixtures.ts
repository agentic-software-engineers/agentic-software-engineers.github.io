/** The example product the tests of the docs' map folders build on, with names that stand for any product. */
export const product = {
  meta: { title: "Example", pages: ["index", "cli", "guide"] },
  folders: [
    { folder: "cli", title: "CLI", links: [{ name: "Screens", url: "/screens/example" }] },
    { folder: "architecture", title: "Architecture", links: [{ name: "Context", url: "/architecture/example/context" }] },
  ],
  cli: { title: "Command line", pages: ["commands"] },
}
