import { z } from "zod"
import { revalidatePath, revalidateTag } from "next/cache"
import sharp from "sharp"
import { contentSchema } from "@/lib/model"
import { db, adminId, audit, signInClient, revision, ready } from "@/lib/server/db"
import {
  cookieName,
  cookieOptions,
  identity,
  digest,
  fail,
  json,
  protect,
  limited,
} from "@/lib/server/guard"
import { deliver } from "@/lib/server/mail"
export const runtime = "nodejs"
export const maxDuration = 45
type Context = { params: Promise<{ action: string }> }
const denied = () => fail("Please sign in again.", 401)
const problem = () =>
  fail("Unable to complete that action. Check your Supabase connection and setup.", 503)
const end = () => {
  const out = json({ ok: true })
  out.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 })
  return out
}
async function login(req: Request) {
  const guard = await limited(req, "login", 8, 900)
  if (guard) return guard
  const parsed = z
    .object({ email: z.email().max(240), password: z.string().min(1).max(256) })
    .safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail("Invalid email or password.", 401)
  const auth = signInClient()
  const { data, error } = await auth.auth.signInWithPassword(parsed.data)
  if (error || !data.session || data.user?.id !== adminId) {
    if (data.session) await auth.auth.signOut({ scope: "local" })
    return fail("Invalid email or password.", 401)
  }
  const age = Math.min(data.session.expires_in, 3600)
  const token = data.session.access_token
  const { error: saveError } = await db()
    .from("portfolio_sessions")
    .insert({
      token_hash: digest(token),
      expires_at: new Date(Date.now() + age * 1000).toISOString(),
    })
  if (saveError) return problem()
  await audit("Signed in")
  const res = json({ ok: true })
  res.cookies.set(cookieName, token, { ...cookieOptions, maxAge: age })
  return res
}
async function upload(r: Request) {
  const limit = await limited(r, "uploads", 30, 600)
  if (limit) return limit
  const form = await r.formData()
  const f = form.get("file"),
    kind = form.get("kind")
  if (!(f instanceof File) || f.size > 4194304 || f.size === 0)
    return fail("Select a non-empty file up to 4 MB.")
  let bytes: Buffer = Buffer.from(await f.arrayBuffer())
  const pdf = kind === "resume"
  if (pdf) {
    if (
      f.type !== "application/pdf" ||
      bytes.subarray(0, 5).toString() !== "%PDF-" ||
      !bytes.subarray(-2048).includes("%%EOF")
    )
      return fail("Select a valid PDF.")
  } else {
    if (kind !== "image" || !["image/png", "image/jpeg", "image/webp"].includes(f.type))
      return fail("Choose a PNG, JPEG or WebP image.")
    try {
      const img = sharp(bytes, { limitInputPixels: 26000000 })
      const meta = await img.metadata()
      if (!["png", "jpeg", "webp"].includes(meta.format) || (meta.pages || 1) > 1)
        return fail("Choose a still PNG, JPEG or WebP.")
      bytes = await img
        .rotate()
        .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer()
    } catch {
      return fail("This image cannot be read. Try a smaller image.")
    }
  }
  const filename = crypto.randomUUID() + (pdf ? ".pdf" : ".webp")
  const { error } = await db()
    .storage.from("portfolio-assets")
    .upload(filename, bytes, { contentType: pdf ? "application/pdf" : "image/webp", upsert: false })
  if (error) return fail("Upload failed. Check the portfolio-assets bucket.", 503)
  await audit(pdf ? "Uploaded a resume" : "Uploaded an image")
  return json({ url: "/api/media/" + filename })
}
export async function POST(req: Request, { params }: Context) {
  try {
    const { action } = await params
    const guard = protect(req, action === "upload")
    if (guard) return guard
    if (action === "login") return login(req).catch(problem)
    const user = await identity()
    if (!user) return action === "logout" ? end() : denied()
    const service = db()
    if (action === "upload") return upload(req).catch(problem)
    if (action === "logout" || action === "revoke") {
      const all = action === "revoke"
      const q = service.from("portfolio_sessions").delete()
      const { error } = await (all
        ? q.not("token_hash", "is", null)
        : q.eq("token_hash", digest(user.token)))
      if (error) return problem()
      await service.auth.admin.signOut(user.token, all ? "global" : "local")
      await audit(all ? "Revoked all sessions" : "Signed out")
      return end()
    }
    const body = await req.json().catch(() => null)
    if (!body) return fail("Invalid request.")
    if (action === "password") {
      const limit = await limited(req, "password", 5, 900)
      if (limit) return limit
      const parsed = z
        .object({ current: z.string().min(1).max(256), password: z.string().min(12).max(72) })
        .safeParse(body)
      if (!parsed.success || Buffer.byteLength(parsed.data.password) > 72)
        return fail("Use 12 to 72 characters, up to 72 bytes.")
      const { data, error } = await signInClient().auth.signInWithPassword({
        email: user.email,
        password: parsed.data.current,
      })
      if (error || data.user?.id !== adminId) return fail("Current password was not accepted.")
      const changed = await service.auth.admin.updateUserById(adminId!, {
        password: parsed.data.password,
      })
      if (changed.error) return fail("Password change failed. Check your password strength.")
      const revoked = await service.from("portfolio_sessions").delete().not("token_hash", "is", null)
      await service.auth.admin.signOut(user.token, "global")
      await audit("Changed password")
      if (revoked.error) return fail("Password changed. Revoke remaining sessions in Security.", 503)
      return end()
    }
    if (action === "publish") {
      const parsed = z
        .object({ id: z.number().int().nonnegative(), content: contentSchema })
        .safeParse(body)
      if (!parsed.success) {
        const issue = parsed.error.issues[0]
        return fail(issue.path.join(".") + " — " + issue.message)
      }
      const { data, error } = await service.rpc("portfolio_publish", {
        p_expected: parsed.data.id,
        p_content: parsed.data.content,
      })
      if (error) return problem()
      if (data === -1) return fail("A newer revision exists. Reload and merge your changes.", 409)
      revalidateTag("portfolio", { expire: 0 })
      revalidatePath("/", "layout")
      return json({ id: data })
    }
    if (action === "message") {
      const parsed = z
        .object({ id: z.uuid(), operation: z.enum(["read", "unread", "delete", "retry"]) })
        .safeParse(body)
      if (!parsed.success) return fail("Invalid operation.")
      const { id, operation } = parsed.data
      if (operation === "retry") {
        const limit = await limited(req, "retry", 12, 600)
        if (limit) return limit
        const { data, error } = await service.from("contact_messages").select().eq("id", id).single()
        if (error || data.mail_status === "sent") return fail("This message cannot be resent.")
        const status = await deliver(data)
        await audit("Retried notification · " + status)
        return json({ status })
      }
      const msgs = service.from("contact_messages")
      const { error } = await (
        operation === "delete" ? msgs.delete() : msgs.update({ is_read: operation === "read" })
      ).eq("id", id)
      if (error) return problem()
      if (operation === "delete") await audit("Deleted a message")
      return json({ ok: true })
    }
    return fail("Not found.", 404)
  } catch {
    return problem()
  }
}
export async function GET(req: Request, { params }: Context) {
  try {
    if (!ready || !(await identity())) return denied()
    const { action } = await params
    const qs = new URL(req.url).searchParams
    const client = db()
    if (action === "stats") {
      const days = Number(qs.get("days"))
      if (![1, 7, 30, 90].includes(days)) return fail("Choose a supported period.")
      const { data, error } = await client.rpc("portfolio_stats", { p_days: days })
      return error ? problem() : json(data)
    }
    if (action === "messages") {
      const page = Number(qs.get("page") || 0)
      if (!Number.isInteger(page) || page < 0 || page > 100000) return fail("Invalid page number.")
      let q = client
        .from("contact_messages")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
      if (qs.get("unread") === "true") q = q.eq("is_read", false)
      const { data, count, error } = await q.range(20 * page, 20 * page + 19)
      return error ? problem() : json({ items: data, count })
    }
    if (action === "history") {
      const { data, error } = await client
        .from("portfolio_revisions")
        .select("id,created_at")
        .order("id", { ascending: false })
        .limit(20)
      return error ? problem() : json(data)
    }
    if (action === "revision") {
      const id = Number(qs.get("id"))
      if (!Number.isSafeInteger(id) || id < 1) return fail("Invalid revision.")
      return json(await revision(id))
    }
    if (action === "audit") {
      const { data, error } = await client
        .from("portfolio_audit")
        .select("action,created_at")
        .order("created_at", { ascending: false })
        .limit(40)
      return error ? problem() : json(data)
    }
    return fail("Not found.", 404)
  } catch {
    return problem()
  }
}
