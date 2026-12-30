/** What the Worker is given: the site's built files, which answer every request in full. */
export interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> }
}

/**
 * The first and last byte a single range asks for within a file of the given length, null for a range past the file,
 * and undefined for a header that names no single range, which the whole file answers.
 */
function byteRange(header: string, length: number): { first: number; last: number } | null | undefined {
  const [, start, end] = header.match(/^bytes=(\d*)-(\d*)$/) ?? []
  // A header that names several ranges or none answers with the whole file
  if (start === undefined || end === undefined || (start === "" && end === "")) return undefined
  // A suffix range takes the last bytes, as many as it names
  if (start === "") return Number(end) === 0 ? null : { first: Math.max(length - Number(end), 0), last: length - 1 }
  const first = Number(start)
  const last = end === "" ? length - 1 : Math.min(Number(end), length - 1)
  // A range that starts past the file, or ends before it starts, holds no bytes
  if (first >= length || last < first) return null
  return { first, last }
}

/** A file's answer that says ranges of it are served. */
function withRanges(file: Response): Response {
  const response = new Response(file.body, file)
  response.headers.set("accept-ranges", "bytes")
  return response
}

/**
 * Answers a range of a file's bytes with 206 and the bytes it names, since Workers answers every request for a file in
 * full and Safari plays a video only from ranges. Every other answer of the files passes through as it is.
 */
const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const file = await env.ASSETS.fetch(request)
    const header = request.headers.get("range")
    const ifRange = request.headers.get("if-range")
    // A whole file answers as the files do, saying that ranges are served
    if (request.method !== "GET" || file.status !== 200 || header === null || (ifRange !== null && ifRange !== file.headers.get("etag"))) {
      return withRanges(file)
    }

    const bytes = await file.arrayBuffer()
    const range = byteRange(header, bytes.byteLength)
    // A header without a single range answers with the whole file
    if (range === undefined) return withRanges(new Response(bytes, file))
    // A range outside the file answers 416 and names the file's length
    if (range === null) return new Response(null, { status: 416, headers: { "content-range": `bytes */${bytes.byteLength}` } })

    const headers = new Headers(file.headers)
    // The slice carries the plain bytes of the file and is labelled as plain bytes
    headers.delete("content-encoding")
    headers.set("accept-ranges", "bytes")
    headers.set("content-range", `bytes ${range.first}-${range.last}/${bytes.byteLength}`)
    headers.set("content-length", String(range.last - range.first + 1))
    return new Response(bytes.slice(range.first, range.last + 1), { status: 206, headers })
  },
}

export default worker
