import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { current, origin } from "@/lib/server/db"
import { breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo"
import { Shell } from "@/components/public"
import { ContactForm } from "@/components/contact"

export async function generateMetadata(): Promise<Metadata> {
  const site = await current()
  const title = "Contact"
  const description = `Get in touch with ${site.profile.name}, ${site.profile.role} in ${site.profile.location}, for software development roles and collaborations.`
  return {
    title,
    description,
    alternates: { canonical: origin + "/contact" },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: origin + "/contact",
      title: `${title} | ${site.profile.name}`,
      description,
    },
    twitter: { card: "summary_large_image", title: `${title} | ${site.profile.name}`, description },
  }
}

export default async function Contact() {
  const site = await current()
  if (!site.settings.visible.includes("contact")) notFound()
  const crumbs = breadcrumbJsonLd(origin, [
    { name: site.profile.name, path: "/" },
    { name: "Contact", path: "/contact" },
  ])
  return (
    <Shell site={site}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(crumbs) }} />
      <h1 className="sr-only">Contact {site.profile.name}</h1>
      <ContactForm profile={site.profile} />
    </Shell>
  )
}
