import { Faq } from "@/components/home/faq"
import { Hero } from "@/components/home/hero"
import { Projects } from "@/components/home/projects"
import { JsonLd } from "@/components/json-ld"
import { home } from "@/lib/structured-data"

export default function Page() {
  return (
    <>
      <JsonLd data={home()} />
      <Hero />
      <Projects />
      <Faq />
    </>
  )
}
