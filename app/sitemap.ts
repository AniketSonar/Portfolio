import type { MetadataRoute } from "next"
import { origin, currentMeta, isPreview } from "@/lib/server/db"
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isPreview) return []
  const { content: s, updatedAt } = await currentMeta()
  const lastModified = updatedAt ? new Date(updatedAt) : undefined
  const paths = ["/", "/resume"]
  if (s.settings.visible.includes("contact")) paths.push("/contact")
  if (s.settings.visible.includes("projects"))
    paths.push("/projects", ...s.projects.map((p) => "/projects/" + p.slug))
  return paths.map((p) => ({
    url: origin + p,
    ...(lastModified && !Number.isNaN(lastModified.getTime()) ? { lastModified } : {}),
  }))
}
