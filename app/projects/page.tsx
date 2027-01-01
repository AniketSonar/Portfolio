import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { current, origin } from "@/lib/server/db"
import { breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo"
import { Shell, Work } from "@/components/public"

export async function generateMetadata(): Promise<Metadata> {
  const site = await current()
  const title = "Projects"
  const description = `Explore software development projects built by ${site.profile.name}, including web applications, APIs and machine learning systems.`
  return {
    title,
    description,
    alternates: { canonical: origin + "/projects" },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: origin + "/projects",
      title: `${title} | ${site.profile.name}`,
      description,
    },
    twitter: { card: "summary_large_image", title: `${title} | ${site.profile.name}`, description },
  }
}

export default async function Projects() {
  const site = await current()
  if (!site.settings.visible.includes("projects")) notFound()
  const crumbs = breadcrumbJsonLd(origin, [
    { name: site.profile.name, path: "/" },
    { name: "Projects", path: "/projects" },
  ])
  return (
    <Shell site={site}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(crumbs) }} />
      <section className="wrap subpage">
        <h1>
          Projects<span>.</span>
        </h1>
        {site.projects.length ? <Work projects={site.projects} /> : <p>No projects published yet.</p>}
      </section>
    </Shell>
  )
}
