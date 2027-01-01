import type { Metadata } from "next"
import localFont from "next/font/local"
import { current, isPreview, origin } from "@/lib/server/db"
import { initial } from "@/lib/defaults"
import "./globals.css"

const display = localFont({
  src: "../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  variable: "--display",
  weight: "300 700",
})
const body = localFont({
  src: "../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  variable: "--body",
  weight: "200 800",
})
const mono = localFont({
  src: "../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--mono",
  weight: "100 800",
  preload: false,
})
export async function generateMetadata(): Promise<Metadata> {
  const { settings: s, profile: p } = await current().catch(() => initial)
  const ogImage = p.hero || p.photo
  const verificationToken =
    process.env.GOOGLE_SITE_VERIFICATION || "xV7beIyF637R75rAqBeMYE7qS65tVvcoqj-DBHP-gGA"
  return {
    metadataBase: new URL(origin),
    title: { default: s.title, template: "%s | " + p.name },
    description: s.description,
    keywords: [
      "Aniket Sonar",
      "Aniket Chandrakant Sonar",
      "Aniket Sonar Portfolio",
      "Full Stack Developer",
      "Backend Developer",
      "Pune",
    ],
    alternates: { canonical: "/" },
    robots: isPreview ? { index: false, follow: false } : { index: true, follow: true },
    verification: { google: verificationToken },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: origin + "/",
      siteName: p.name,
      title: s.title,
      description: s.description,
      images: ogImage ? [{ url: ogImage, alt: p.name }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: s.title,
      description: s.description,
      images: ogImage ? [ogImage] : [],
    },
  }
}
export default async function Root({ children }: { children: React.ReactNode }) {
  const { settings } = await current().catch(() => initial)
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      data-accent={settings.accent}
      data-default={settings.theme}
      className={[display.variable, body.variable, mono.variable].join(" ")}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(()=>{const d=document.documentElement;let t=d.dataset.default;try{t=localStorage.getItem('as-theme')||t}catch{}d.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):t})()`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
