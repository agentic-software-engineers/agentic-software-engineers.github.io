import { globSync, readFileSync, statSync } from "node:fs"
import { sep } from "node:path"

import { expect, test } from "@playwright/test"

import worker from "../worker/index"
import { video } from "./fixtures"

/** The assets as the Worker reads them: the example video with its tag, a full answer to every request as Workers gives it. */
const assets = {
  fetch: async (request: Request) => {
    const found = new URL(request.url).href === video.url
    return new Response(found ? video.bytes : null, { status: found ? 200 : 404, headers: found ? { "content-type": "video/mp4", etag: video.etag } : {} })
  },
}

/** The Worker's answer to a request for the example video with the given headers. */
const get = (headers: Record<string, string> = {}, method = "GET") => worker.fetch(new Request(video.url, { method, headers }), { ASSETS: assets })

// A range of bytes answers 206 with those bytes and names them in Content-Range.
test("a range answers 206 with its bytes", async () => {
  const response = await get({ range: "bytes=2-5" })

  expect(response.status).toBe(206)
  expect(response.headers.get("content-range")).toBe("bytes 2-5/10")
  expect(response.headers.get("content-length")).toBe("4")
  expect(Buffer.from(await response.arrayBuffer()).toString()).toBe("2345")
})

// An open range runs to the last byte.
test("an open range runs to the end", async () => {
  const response = await get({ range: "bytes=7-" })

  expect(response.headers.get("content-range")).toBe("bytes 7-9/10")
})

// A suffix range takes the last bytes.
test("a suffix range takes the last bytes", async () => {
  const response = await get({ range: "bytes=-3" })

  expect(response.headers.get("content-range")).toBe("bytes 7-9/10")
})

// A range that ends past the file ends at its last byte.
test("a range past the end ends at the last byte", async () => {
  const response = await get({ range: "bytes=8-100" })

  expect(response.headers.get("content-range")).toBe("bytes 8-9/10")
})

// A range that starts past the file answers 416 and names the file's length.
test("a range past the file answers 416", async () => {
  const response = await get({ range: "bytes=10-" })

  expect(response.status).toBe(416)
  expect(response.headers.get("content-range")).toBe("bytes */10")
})

// A request without a range answers with the whole file and says that ranges are served.
test("a request without a range answers the whole file", async () => {
  const response = await get()

  expect(response.status).toBe(200)
  expect(response.headers.get("accept-ranges")).toBe("bytes")
  expect(Buffer.from(await response.arrayBuffer())).toEqual(video.bytes)
})

// Several ranges answer with the whole file, as a server may when it serves one range at a time.
test("several ranges answer the whole file", async () => {
  const response = await get({ range: "bytes=0-1,4-5" })

  expect(response.status).toBe(200)
})

// A range under If-Range with another tag answers with the whole file, since the file changed.
test("a range for a changed file answers the whole file", async () => {
  const response = await get({ range: "bytes=0-1", "if-range": '"older"' })

  expect(response.status).toBe(200)
})

// A range under If-Range with the file's own tag answers with the range.
test("a range for an unchanged file answers the range", async () => {
  const response = await get({ range: "bytes=0-1", "if-range": video.etag })

  expect(response.status).toBe(206)
})

// A range of a file the assets label as encoded answers its bytes without the label, since the slice is plain bytes.
test("a range drops the encoding of the whole file", async () => {
  const encoded = { fetch: async () => new Response(video.bytes, { headers: { "content-type": "video/mp4", "content-encoding": "gzip" } }) }

  const response = await worker.fetch(new Request(video.url, { headers: { range: "bytes=0-1" } }), { ASSETS: encoded })

  expect(response.status).toBe(206)
  expect(response.headers.get("content-encoding")).toBeNull()
})

// An address the assets lack answers as the assets do.
test("a missing video answers as the assets do", async () => {
  const response = await worker.fetch(new Request("https://example.com/_next/static/media/missing.mp4", { headers: { range: "bytes=0-1" } }), { ASSETS: assets })

  expect(response.status).toBe(404)
})

/* Every video the build wrote, by its address and its length in bytes */
const videos = globSync("out/**/*.mp4").map((file) => ({ path: file.slice("out".length).split(sep).join("/"), size: statSync(file).size }))

// Every video answers the browser's range request with 206 and the bytes it names, as the Worker serves the site.
test("every video answers a range in the browser with its bytes", async ({ page }) => {
  await page.goto("/")

  const answers = await page.evaluate(async (paths) => {
    // Ask each video for its first two bytes, as a player does
    return Promise.all(
      paths.map(async (path) => {
        const response = await fetch(path, { headers: { range: "bytes=0-1" }, cache: "no-store" })
        return { path, status: response.status, range: response.headers.get("content-range"), length: (await response.arrayBuffer()).byteLength }
      }),
    )
  }, videos.map(({ path }) => path))

  expect(videos.length).toBeGreaterThan(0)
  expect(answers).toEqual(videos.map(({ path, size }) => ({ path, status: 206, range: `bytes 0-1/${size}`, length: 2 })))
})

/* Every page that shows a video, by its address */
const videoPages = globSync("out/**/*.html")
  .filter((file) => readFileSync(file, "utf8").includes("<video"))
  .map((file) => file.slice("out".length, -".html".length).split(sep).join("/"))

// Every page with a video plays it, which Safari does only from ranges.
test("every video plays on its page", async ({ page }) => {
  const problems: string[] = []

  // Open each page and wait for its video to play or fail
  for (const path of videoPages) {
    await page.goto(path)
    const video = page.locator("video").first()
    await expect
      .poll(() => video.evaluate((element: HTMLVideoElement) => element.error?.message ?? (element.currentTime > 0 ? "playing" : "waiting")), { timeout: 30_000 })
      .not.toBe("waiting")
    const state = await video.evaluate((element: HTMLVideoElement) => element.error?.message ?? "playing")
    // A video that failed names its error
    if (state !== "playing") problems.push(`${path}: ${state}`)
  }

  expect(videoPages.length).toBeGreaterThan(0)
  expect(problems).toEqual([])
})
