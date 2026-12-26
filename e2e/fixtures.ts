/** The example product the tests of the docs' map folders build on, with names that stand for any product. */
export const product = {
  meta: { title: "Example", pages: ["index", "setup", "comparison"] },
  folders: [
    { folder: "cli", title: "CLI", links: [{ name: "Screens", url: "/screens/example" }] },
    { folder: "architecture", title: "Architecture", links: [{ name: "Context", url: "/architecture/example/context" }], last: true },
  ],
  cli: { title: "Command line", pages: ["commands"] },
}

/**
 * The example menu the tests of the screen map build on: a first screen and two groups of screens, one of them ending
 * in a command, with each node's size and a hand layout that places every node, label and line.
 */
export const menu = {
  graph: {
    screens: {
      main: { title: "Start", kind: "select", group: "main", file: "main" },
      alpha: { title: "Alpha", kind: "select", group: "alpha", file: "alpha" },
      "alpha/one": { title: "One", kind: "input", group: "alpha", file: "alpha-one" },
      beta: { title: "Beta", kind: "select", group: "beta", file: "beta" },
      "beta/one": { title: "One", kind: "input", group: "beta", file: "beta-one" },
    },
    commands: { "alpha/done": { lines: ["example run"], group: "alpha" } },
    edges: [
      ["main", "alpha", "Alpha"],
      ["main", "beta", "Beta"],
      ["alpha", "alpha/one", "One"],
      ["alpha/one", "alpha/done", "Save"],
      ["beta", "beta/one", "One"],
    ] as [string, string, string][],
    returns: [
      ["alpha", "main", "Back"],
      ["alpha/done", "alpha", "Again"],
      ["alpha/done", "main", "Done"],
      ["beta", "main", "Back"],
    ] as [string, string, string][],
  },
  size: {
    main: { width: 200, height: 100 },
    alpha: { width: 200, height: 100 },
    "alpha/one": { width: 200, height: 100 },
    "alpha/done": { width: 160, height: 40 },
    beta: { width: 200, height: 100 },
    "beta/one": { width: 200, height: 100 },
  },
  placed: {
    nodes: {
      main: { x: 0, y: 0 },
      alpha: { x: 400, y: 0 },
      "alpha/one": { x: 800, y: 0 },
      "alpha/done": { x: 1200, y: 0 },
      beta: { x: 400, y: 400 },
      "beta/one": { x: 800, y: 400 },
    },
    labels: {
      "main->alpha": { x: 260, y: 20 },
      "main->beta": { x: 270, y: 420 },
      "alpha->alpha/one": { x: 660, y: 20 },
      "alpha/one->alpha/done": { x: 1060, y: -10 },
      "beta->beta/one": { x: 660, y: 420 },
      "alpha->main": { x: 260, y: 74 },
      "alpha/done->alpha": { x: 900, y: -50 },
      "alpha/done->main": { x: 700, y: -70 },
      "beta->main": { x: 310, y: 300 },
    },
    routes: {
      "main->alpha": [{ x: 200, y: 50 }, { x: 400, y: 50 }],
      "main->beta": [{ x: 200, y: 60 }, { x: 260, y: 60 }, { x: 260, y: 450 }, { x: 400, y: 450 }],
      "alpha->alpha/one": [{ x: 600, y: 50 }, { x: 800, y: 50 }],
      "alpha/one->alpha/done": [{ x: 1000, y: 20 }, { x: 1200, y: 20 }],
      "beta->beta/one": [{ x: 600, y: 450 }, { x: 800, y: 450 }],
      "alpha->main": [{ x: 400, y: 70 }, { x: 200, y: 70 }],
      "alpha/done->alpha": [{ x: 1200, y: 10 }, { x: 1190, y: 10 }, { x: 1190, y: -20 }, { x: 610, y: -20 }, { x: 610, y: 20 }, { x: 600, y: 20 }],
      "alpha/done->main": [{ x: 1200, y: 30 }, { x: 1180, y: 30 }, { x: 1180, y: -40 }, { x: 210, y: -40 }, { x: 210, y: 90 }, { x: 200, y: 90 }],
      "beta->main": [{ x: 400, y: 470 }, { x: 300, y: 470 }, { x: 300, y: 80 }, { x: 200, y: 80 }],
    },
  },
}
