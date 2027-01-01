import { test } from "node:test"
import assert from "node:assert/strict"
import { contentSchema, contactSchema, eventSchema } from "../lib/model"
import { initial } from "../lib/defaults"
import { fingerprint, classify, geo, referrer } from "../lib/metrics"
import { readFileSync } from "node:fs"
test("default content has a resume and needs no image files", () => {
  assert.deepEqual(contentSchema.parse(initial), initial)
  assert.equal(readFileSync("assets/Aniket_Sonar_MCA.pdf").subarray(0, 5).toString(), "%PDF-")
  assert.equal(initial.profile.hero, "")
  assert.equal(initial.profile.photo, "")
  assert.ok(initial.projects.every((p) => p.image === ""))
})
test("preserve owner uploads and drop only the removed artwork from older revisions", () => {
  const data = structuredClone(initial)
  data.profile.hero = "/images/workspace.webp"
  data.profile.photo = "/api/media/5d55db09-f172-47bc-b220-d6b7c734bedd.webp"
  data.projects[0].image = "/images/railway.webp"
  data.projects[1].image = data.profile.photo
  data.settings.accent = "orange"
  const saved = contentSchema.parse(data)
  assert.equal(saved.profile.hero, "")
  assert.equal(saved.profile.photo, data.profile.photo)
  assert.equal(saved.projects[0].image, "")
  assert.equal(saved.projects[1].image, data.profile.photo)
  assert.equal(saved.settings.accent, "orange")
  data.profile.hero = "https://example.com/image.jpg"
  assert.equal(contentSchema.safeParse(data).success, false)
})
test("reject duplicate slugs, non-HTTPS links and unsupported asset paths", () => {
  const a = structuredClone(initial)
  a.projects[1].slug = a.projects[0].slug
  assert.equal(contentSchema.safeParse(a).success, false)
  const b = structuredClone(initial)
  b.profile.linkedin = "javascript:alert('example')"
  assert.equal(contentSchema.safeParse(b).success, false)
  assert.equal(
    contentSchema.safeParse({ ...initial, resume: "https://example.com/file.pdf" }).success,
    false,
  )
})
test("validate subject, email, honeypot and message size", () => {
  const data = {
    name: "Someone",
    email: "person@example.org",
    message: "Hello, I have a question.",
    subject: "New opportunity",
    website: "",
  }
  assert.ok(contactSchema.safeParse(data).success)
  for (const patch of [
    { email: "no" },
    { subject: "a\nb" },
    { website: "spam" },
    { message: "" },
    { message: "x".repeat(4001) },
  ])
    assert.equal(contactSchema.safeParse({ ...data, ...patch }).success, false)
})
test("accept public analytics paths and exclude internal pages and private query strings", () => {
  const event = { event: "view", path: "/projects/train", target: "", referrer: "" }
  assert.ok(eventSchema.safeParse(event).success)
  for (const path of ["/admin", "/admin/login", "/resume?key=example", "https://example.org"])
    assert.equal(eventSchema.safeParse({ ...event, path }).success, false)
  assert.equal(eventSchema.safeParse({ ...event, event: "contact" }).success, false)
})
test("classify traffic and omit full URLs", () => {
  assert.deepEqual(classify("Android 15 Chrome/130 Mobile"), {
    os: "Android",
    device: "Mobile",
    browser: "Chrome",
  })
  assert.equal(classify("iPad Safari").device, "Tablet")
  assert.equal(referrer("example.org"), "example.org")
  assert.equal(referrer("example.org/a?q=private"), "Direct")
  assert.deepEqual(
    geo(
      new Request("https://example.org", {
        headers: { "x-vercel-ip-city": "New%20Delhi", "x-vercel-ip-country": "IN" },
      }),
    ),
    { city: "New Delhi", country: "IN" },
  )
  assert.notEqual(fingerprint("secret1", "v"), fingerprint("secret2", "v"))
})
