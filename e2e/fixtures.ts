/** The example product the tests of the docs' map folders build on, with names that stand for any product. */
export const product = {
  meta: { title: "Example", pages: ["index", "setup", "comparison"] },
  folders: [
    { folder: "cli", title: "CLI", links: [{ name: "Screens", url: "/screens/example" }] },
    { folder: "architecture", title: "Architecture", links: [{ name: "Context", url: "/architecture/example/context" }], last: true },
  ],
  cli: { title: "Command line", pages: ["commands"] },
}
