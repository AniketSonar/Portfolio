import { eventSchema } from "@/lib/model"
import { protect, limited, fail, json, recordEvent, shouldTrack, readBoundedJson } from "@/lib/server/guard"
export async function POST(req: Request) {
  try {
    if (!shouldTrack(req)) return new Response(null, { status: 204 })
    const guard = protect(req)
    if (guard) return guard
    const parsed = await readBoundedJson(req, 16384)
    if (parsed.tooLarge) return fail("Request too large.", 413)
    const input = eventSchema.safeParse(parsed.data)
    if (!input.success) return fail("Invalid event")
    const rate = await limited(req, "events", 100, 60)
    if (rate) return rate
    const { event, path, target, referrer } = input.data
    await recordEvent(req, event, path, target, referrer)
    return json({ ok: true })
  } catch {
    return fail("Event unavailable", 503)
  }
}
