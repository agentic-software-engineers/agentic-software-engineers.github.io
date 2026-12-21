/**
 * Takes a snapshot of every default feature store for the menu in the browser: pulls each store's collection, the
 * devcontainer-collection.json it publishes as its latest artifact, and writes it unchanged to
 * public/stores/<store>/devcontainer-collection.json. The site build runs it on each deploy and on its daily schedule.
 */
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"

/** The stores a new o3s home offers features from, as o3s names them in the checkout products.mjs brought in. */
const { stores } = JSON.parse(readFileSync(".products/o3s/docs/stores.json", "utf8"))

/** The media type the Dev Container spec gives a store's collection layer. */
const collection = "application/vnd.devcontainers.collection.layer.v1+json"
const manifest = "application/vnd.oci.image.manifest.v1+json"
const target = "public/stores"

/** Asks the registry for a resource, taking the anonymous pull token its challenge points to. */
async function pull(url, accept, token) {
  const res = await fetch(url, { headers: { Accept: accept, ...(token ? { Authorization: `Bearer ${token}` } : {}) } })
  // Answer a bearer challenge once with the token the registry hands anonymous readers
  if (res.status === 401 && !token) {
    const challenge = res.headers.get("www-authenticate") ?? ""
    const params = Object.fromEntries([...challenge.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]))
    // Fail the build when the registry asks for a login the snapshot lacks
    if (!challenge.startsWith("Bearer") || !params.realm) throw new Error(`${url} asks for ${challenge || "a login"}`)
    const auth = new URL(params.realm)
    // Pass on the service and scope the challenge names
    for (const key of ["service", "scope"]) if (params[key]) auth.searchParams.set(key, params[key])
    const answer = await fetch(auth)
    // Fail the build when the registry withholds the token
    if (!answer.ok) throw new Error(`${auth.origin} hands no token: ${answer.status}`)
    const { token: issued, access_token } = await answer.json()
    return pull(url, accept, issued ?? access_token)
  }
  // Fail the build when the registry answers with an error
  if (!res.ok) throw new Error(`${url} answers ${res.status}`)
  return { body: Buffer.from(await res.arrayBuffer()), token }
}

rmSync(target, { recursive: true, force: true })
// Bring each store's collection, checked against its digest
for (const store of stores) {
  const [registry, ...path] = store.split("/")
  const base = `https://${registry}/v2/${path.join("/")}`
  const { body, token } = await pull(`${base}/manifests/latest`, manifest)
  const layer = JSON.parse(body.toString("utf8")).layers?.find((l) => l.mediaType === collection)
  // Fail the build when the store's latest artifact holds no collection
  if (!layer) throw new Error(`${store}:latest holds no ${collection} layer`)
  const blob = (await pull(`${base}/blobs/${layer.digest}`, collection, token)).body
  const digest = `sha256:${createHash("sha256").update(blob).digest("hex")}`
  // Fail the build when the collection differs from the digest its manifest names
  if (digest !== layer.digest) throw new Error(`${store}: the collection reads as ${digest}, the manifest names ${layer.digest}`)
  const features = JSON.parse(blob.toString("utf8")).features?.length ?? 0
  mkdirSync(`${target}/${store}`, { recursive: true })
  writeFileSync(`${target}/${store}/devcontainer-collection.json`, blob)
  console.log(`${store}: ${features} features, ${layer.digest}`)
}
