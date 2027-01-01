import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { FiGithub } from "react-icons/fi"
import { ExternalLink } from "lucide-react"
import { current, origin } from "@/lib/server/db"
import { breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo"
import { Shell, Tags } from "@/components/public"
import { Button } from "@/components/ui/button"

export const revalidate = 120
export const dynamicParams = true

export async function generateStaticParams() {
  const site = await current().catch(() => null)
  if (!site || !site.settings.visible.includes("projects")) return []
  return site.projects.map((p) => ({ slug: p.slug }))
}

type Props = { params: Promise<{ slug: string }> }
async function project({ params }: Props) {
  const { slug } = await params,
    site = await current(),
    p = site.projects.find((x) => x.slug === slug)
  if (!p || !site.settings.visible.includes("projects")) notFound()
  return { site, p }
}
export async function generateMetadata(props: Props) {
  const { site, p } = await project(props)
  const url = origin + "/projects/" + p.slug
  return {
    title: p.title,
    description: p.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "en_IN",
      url,
      title: `${p.title} | ${site.profile.name}`,
      description: p.summary,
      images: p.image ? [{ url: p.image, alt: p.title }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: `${p.title} | ${site.profile.name}`,
      description: p.summary,
      images: p.image ? [p.image] : [],
    },
  }
}
export default async function Detail(props: Props) {
  const { site, p } = await project(props)
  const crumbs = breadcrumbJsonLd(origin, [
    { name: site.profile.name, path: "/" },
    { name: "Projects", path: "/projects" },
    { name: p.title, path: "/projects/" + p.slug },
  ])
  return (
    <Shell site={site}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(crumbs) }} />
      <article className="wrap subpage case">
        <Link className="inline-link" href="/projects">
          All projects
        </Link>
        <h1>
          {p.title}
          <span>.</span>
        </h1>
        <p className="lead">{p.summary}</p>
        <Tags tags={p.stack} />
        {p.image && (
          <Image
            priority
            alt={p.title + " screenshot"}
            src={p.image}
            width={1254}
            height={622}
            sizes="(max-width: 960px) 95vw, 920px"
            unoptimized={p.image.startsWith("/api/")}
          />
        )}
        <p className="multiline">{p.details}</p>
        <div className="row">
          {p.github && (
            <Button asChild variant="ink">
              <a
                data-event="github"
                data-target={p.slug}
                href={p.github}
                target="_blank"
                rel="noreferrer"
              >
                <FiGithub />
                Source code
              </a>
            </Button>
          )}
          {p.live && (
            <Button asChild>
              <a
                href={p.live}
                target="_blank"
                rel="noreferrer"
                data-event="demo"
                data-target={p.slug}
              >
                <ExternalLink size={17} />
                Live demo
              </a>
            </Button>
          )}
        </div>
      </article>
    </Shell>
  )
}
