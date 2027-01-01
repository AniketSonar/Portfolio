import type { MetadataRoute } from "next"
import { origin } from "@/lib/server/db"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/media/"],
      disallow: ["/api/admin/", "/api/contact", "/api/events"],
    },
    sitemap: origin + "/sitemap.xml",
  }
}
