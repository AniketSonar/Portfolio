import { z } from "zod"

const text = (max = 140) => z.string().trim().min(1, "Required").max(max)
const optional = (max = 240) => z.string().trim().max(max)
const web = z.url({ protocol: /^https$/ }).max(1500)
const link = z.union([web, z.literal("")])
const picture = z
  .string()
  .regex(
    /^(?:\/images\/(?:railway|delivery|workspace)\.webp|\/api\/media\/[0-9a-f-]{36}\.webp|)$/,
    "Choose an uploaded image",
  )
  // Old revisions can still point at artwork removed in v2. Keep user uploads intact.
  .transform((value) => (value.startsWith("/images/") ? "" : value))
const record = z.object({
  title: text(),
  place: optional(),
  period: optional(64),
  description: optional(1800),
  url: link,
})
export const sections = [
  "projects",
  "about",
  "skills",
  "experience",
  "education",
  "certifications",
  "achievements",
  "contact",
] as const
export type Section = (typeof sections)[number]
const project = z.object({
  title: text(),
  slug: z
    .string()
    .max(85)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens"),
  image: picture,
  summary: text(400),
  details: text(5000),
  stack: text(300),
  github: link,
  live: link,
  featured: z.boolean(),
})
export const contentSchema = z
  .object({
    profile: z.object({
      name: text(65),
      initials: text(5),
      greeting: text(45),
      role: text(85),
      intro: text(330),
      location: text(70),
      bio: text(2400),
      email: z.email().max(190),
      phone: optional(30).default("+91 88620 16664"),
      photo: picture,
      hero: picture,
      github: link,
      linkedin: link,
      contactHeading: text(90),
      contactIntro: text(450),
      availability: optional(90),
    }),
    resume: z.string().regex(/^(?:\/api\/original-resume|\/api\/media\/[0-9a-f-]{36}\.pdf)$/),
    settings: z.object({
      title: text(95),
      description: text(240),
      accent: z.enum(["teal", "blue", "green", "orange"]),
      theme: z.enum(["light", "dark", "system"]),
      visible: z.array(z.enum(sections)).max(8),
      workTitle: text(55),
    }),
    projects: z.array(project).max(50),
    skills: z.array(z.object({ title: text(80), items: text(450) })).max(25),
    experience: z.array(record).max(40),
    education: z.array(record).max(30),
    certifications: z.array(record).max(80),
    achievements: z.array(record).max(40),
  })
  .superRefine((v, ctx) => {
    const slugs = new Set<string>()
    v.projects.forEach((p, i) => {
      if (slugs.has(p.slug))
        ctx.addIssue({
          code: "custom",
          message: "Use a unique project slug",
          path: ["projects", i, "slug"],
        })
      slugs.add(p.slug)
    })
    if (new Set(v.settings.visible).size !== v.settings.visible.length)
      ctx.addIssue({ code: "custom", message: "Duplicate sections", path: ["settings", "visible"] })
  })
export type Portfolio = z.infer<typeof contentSchema>
export type Project = Portfolio["projects"][number]
export type Entry = Portfolio["experience"][number]
export type Revision = { id: number; created_at: string }
export const contactSchema = z.object({
  name: text(90).refine((v) => !/[\r\n]/.test(v), "Use a single line"),
  email: z.email("Enter a valid email").max(200),
  subject: text(140).refine((v) => !/[\r\n]/.test(v), "Use a single line"),
  message: text(4000).min(10, "Write at least 10 characters"),
  website: z.string().max(0),
})
export type Contact = z.infer<typeof contactSchema>
export const eventTypes = [
  "view",
  "project",
  "download",
  "github",
  "linkedin",
  "demo",
  "email",
  "contact",
] as const
export type EventType = (typeof eventTypes)[number]
export const eventSchema = z.object({
  event: z.enum(eventTypes).exclude(["contact"]),
  path: z
    .string()
    .max(120)
    .regex(/^\/(?:projects(?:\/[a-z0-9-]+)?|contact|resume)?$/),
  referrer: z.string().max(255),
  target: z.string().regex(/^[a-z0-9-]{0,90}$/),
})
export type Message = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  created_at: string
  is_read: boolean
  mail_status: "pending" | "sent" | "failed" | "unconfigured"
}
export type Rank = { label: string; count: number }
export type Stats = {
  views: number
  visitors: number
  downloads: number
  contacts: number
  projects: number
  series: { day: string; views: number; visitors: number }[]
  breakdowns: Record<string, Rank[]>
  recent: {
    created_at: string
    event: string
    path: string
    device: string
    city: string
    country: string
    target: string
  }[]
}
export type Audit = { created_at: string; action: string }
export const phoneHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "")
export const chunks = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
export const timestamp = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  })
