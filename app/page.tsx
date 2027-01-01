import type { Metadata } from "next"
import { current, origin } from "@/lib/server/db"
import { serializeJsonLd } from "@/lib/seo"
import { Shell, Hero, Sections } from "@/components/public"

export const revalidate = 120

export async function generateMetadata(): Promise<Metadata> {
  const { settings: s, profile: p } = await current()
  const image = p.hero || p.photo
  return {
    title: { absolute: s.title },
    description: s.description,
    alternates: { canonical: origin + "/" },
    openGraph: {
      type: "profile",
      locale: "en_IN",
      url: origin + "/",
      siteName: p.name,
      title: s.title,
      description: s.description,
      images: image ? [{ url: image, alt: p.name }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: s.title,
      description: s.description,
      images: image ? [image] : [],
    },
  }
}

export default async function Home() {
  const site = await current()
  const p = site.profile
  const personId = origin + "/#person"
  const websiteId = origin + "/#website"
  const education = site.settings.visible.includes("education")
    ? site.education
        .filter((e) => e.place)
        .map((e) => ({
          "@type": "EducationalOrganization",
          name: e.place,
        }))
    : []
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: origin + "/",
        name: p.name,
        description: site.settings.description,
        inLanguage: "en-IN",
        publisher: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": origin + "/#profile",
        url: origin + "/",
        name: site.settings.title,
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: p.name,
        alternateName: "Aniket Chandrakant Sonar",
        jobTitle: p.role,
        url: origin + "/",
        ...(p.photo ? { image: origin + p.photo } : {}),
        ...(p.location ? { homeLocation: { "@type": "Place", name: p.location } } : {}),
        ...(education.length ? { alumniOf: education } : {}),
        sameAs: [p.github, p.linkedin].filter(Boolean),
      },
    ],
  }
  return (
    <Shell site={site}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
      />
      <Hero site={site} />
      <Sections site={site} />
    </Shell>
  )
}
