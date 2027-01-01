import { revision, db } from "@/lib/server/db"
import { fail, json, limited, protect, recordEvent, readBoundedJson, shouldTrack } from "@/lib/server/guard"
import { contactSchema } from "@/lib/model"
import { deliver } from "@/lib/server/mail"
export const runtime = "nodejs"
export const maxDuration = 45
export async function POST(req: Request) {
  try {
    const guard = protect(req)
    if (guard) return guard
    const parsed = await readBoundedJson(req, 700000)
    if (parsed.tooLarge) return fail("Request too large.", 413)
    const body = parsed.data as Record<string, unknown> | null
    const result = contactSchema.safeParse(body)
    if (!result.success) return fail("Check the fields and try again.")
    const rate = await limited(req, "contact", 5, 900)
    if (rate) return rate
    if (!(await revision()).content.settings.visible.includes("contact"))
      return fail("The contact form is closed.", 404)
    const { name, email, subject, message } = result.data
    const { data, error } = await db()
      .from("contact_messages")
      .insert({ name, email, subject, message })
      .select()
      .single()
    if (error) return fail("Message could not be saved. Please email me directly.", 503)
    await Promise.allSettled([
      deliver(data),
      body?.optOut === true || !shouldTrack(req)
        ? Promise.resolve()
        : recordEvent(req, "contact", body?.path === "/contact" ? "/contact" : "/"),
    ])
    return json({ ok: true }, 201)
  } catch {
    return fail("Service unavailable. Please email me directly.", 503)
  }
}
