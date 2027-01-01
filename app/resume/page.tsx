import type { Metadata } from "next"
import { Download, ExternalLink } from "lucide-react"
import { current, origin } from "@/lib/server/db"
import { breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo"
import { Shell } from "@/components/public"
import { Button } from "@/components/ui/button"

export async function generateMetadata(): Promise<Metadata> {
  const site = await current()
  const title = "Resume"
  const description = `View and download the latest resume of ${site.profile.name}, ${site.profile.role} based in ${site.profile.location}.`
  return {
    title,
    description,
    alternates: { canonical: origin + "/resume" },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: origin + "/resume",
      title: `${title} | ${site.profile.name}`,
      description,
    },
    twitter: { card: "summary_large_image", title: `${title} | ${site.profile.name}`, description },
  }
}

export default async function Resume() {
  const site = await current()
  const crumbs = breadcrumbJsonLd(origin, [
    { name: site.profile.name, path: "/" },
    { name: "Resume", path: "/resume" },
  ])
  return (
    <Shell site={site}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(crumbs) }} />
      <section className="wrap subpage">
        <div className="section-head">
          <h1>
            Resume<span>.</span>
          </h1>
          <div className="row">
            <a className="inline-link" href={site.resume} target="_blank" rel="noreferrer">
              Open PDF <ExternalLink size={15} />
            </a>
            <Button asChild>
              <a
                href={site.resume}
                download={site.profile.name.replaceAll(" ", "_") + "_Resume.pdf"}
                data-event="download"
              >
                <Download size={18} />
                Download PDF
              </a>
            </Button>
          </div>
        </div>
        <iframe title={site.profile.name + " resume"} src={site.resume} className="pdf" />
      </section>
    </Shell>
  )
}
