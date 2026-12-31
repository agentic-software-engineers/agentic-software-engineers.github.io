import type { Metadata } from "next"

import { pageMetadata, site } from "@/lib/site"

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "What this site processes, and what stays in your browser.",
  path: "/privacy",
})

/** The privacy page: a static site that sets no cookies, runs no analytics and loads nothing from other servers. */
export default function PrivacyPage() {
  return (
    <div className="prose mx-auto w-full max-w-3xl px-4 py-16">
      <h1>Privacy</h1>
      <p>This site is static. It sets no cookies, runs no analytics and loads nothing from other servers.</p>

      <h2>Who runs this site</h2>
      <p>
        The <a href={site.links.github}>{site.name}</a> organization on GitHub runs this site.{" "}
        For questions, <a href={`${site.links.repo}/issues`}>open an issue</a>.
      </p>

      <h2>Hosting</h2>
      <p>
        Cloudflare serves this site with Cloudflare Workers. On each visit Cloudflare processes technical data such as your IP address, the
        time, the page you open and details of your browser. This is needed to deliver the site and protect it from attacks.
      </p>
      <p>
        The legal basis is the legitimate interest in a secure and reachable site (Art. 6(1)(f) GDPR). This site keeps no
        record of visits itself. The{" "}
        <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a> states how long Cloudflare keeps
        the data.
      </p>
      <p>
        Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, USA processes the data on this site&apos;s behalf
        and may process it in the USA too. Cloudflare bases this on the EU-U.S. Data Privacy Framework (Art. 45 GDPR) and,
        as a fallback, on the EU Standard Contractual Clauses (Art. 46 GDPR).
      </p>

      <h2>What stays in your browser</h2>
      <p>These choices stay in your browser&apos;s local storage and never reach a server.</p>
      <ul>
        <li>
          <strong>platform:</strong> the platform you pick in the docs tabs.
        </li>
        <li>
          <strong>theme:</strong> light, dark or system.
        </li>
      </ul>

      <h2>Fonts and search</h2>
      <p>The fonts come from this site. Search runs in your browser on an index this site serves, so your queries stay on your device.</p>

      <h2>Links to other sites</h2>
      <p>Links lead to other sites. Once you follow one, that site&apos;s privacy policy applies.</p>

      <h2>Your rights</h2>
      <p>
        Under the GDPR you have the right to access, correction, deletion, restriction, portability and objection, and the
        right to complain to a data protection authority.
      </p>
      <p>
        As this site keeps no personal data about you, a request would usually concern the data Cloudflare processes, which{" "}
        <a href="https://www.cloudflare.com/privacypolicy/">its own privacy policy</a> covers.
      </p>
    </div>
  )
}
