import type { Graph, Thing, WithContext } from "schema-dts"

/**
 * A page's structured data, as the script Next.js's JSON-LD guide renders. Each "<" is written as its unicode escape,
 * so no text in the data can close the script.
 */
export function JsonLd({ data }: { data: WithContext<Thing> | Graph }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
}
