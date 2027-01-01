import "server-only"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { adminId, db, ready } from "./db"
import { fingerprint, classify, geo, referrer } from "../metrics"
import { tracking } from "./db"
import type { EventType } from "../model"

export const cookieName = "portfolio-owner"
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
}
export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
export const fail = (error: string, status = 400) => json({ error }, status)
export const digest = (input: string) => fingerprint(process.env.ANALYTICS_SECRET!, input)
export function remote(r: Request) {
  const source = process.env.VERCEL
    ? r.headers.get("x-vercel-forwarded-for")
    : r.headers.get("x-forwarded-for")
  return source?.split(",")[0].trim() || "local"
}
export function protect(r: Request, upload = false) {
  const origin = r.headers.get("origin")
  const host = r.headers.get("host")
  if (
    !origin ||
    !host ||
    ![
      "https://" + host,
      ...(process.env.NODE_ENV === "development" || !process.env.VERCEL ? ["http://" + host] : []),
    ].includes(origin) ||
    r.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Invalid origin.", 403)
  if (!ready)
    return fail("This preview cannot accept messages or sign-ins. Please use the email link.", 503)
  if (
    !r.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith(upload ? "multipart/form-data;" : "application/json")
  )
    return fail("Unsupported content type.", 415)
  if (Number(r.headers.get("content-length") || 0) > (upload ? 4205000 : 700000))
    return fail("Request too large.", 413)
}
export async function limited(r: Request, scope: string, max: number, seconds: number) {
  const { data, error } = await db().rpc("portfolio_allow", {
    p_key: digest(scope + ":" + remote(r)),
    p_limit: max,
    p_seconds: seconds,
  })
  if (error) return fail("Service unavailable. Check your database setup.", 503)
  if (!data) return fail("Too many requests. Please try again later.", 429)
}
export async function identity() {
  if (!ready) return null
  const token = (await cookies()).get(cookieName)?.value
  if (!token) return null
  const client = db()
  const {
    data: { user },
    error,
  } = await client.auth.getUser(token)
  if (error || user?.id !== adminId || !user?.email) return null
  const { data } = await client
    .from("portfolio_sessions")
    .select("expires_at")
    .eq("token_hash", digest(token))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle()
  return data ? { email: user.email, token } : null
}
export function shouldTrack(r: Request) {
  const ua = (r.headers.get("user-agent") || "").slice(0, 450)
  return (
    tracking &&
    r.headers.get("dnt") !== "1" &&
    r.headers.get("sec-gpc") !== "1" &&
    !/bot|spider|crawler|headless|preview/i.test(ua)
  )
}
export async function readBoundedJson(r: Request, maxBytes = 700000) {
  if (!r.body) return { tooLarge: false, data: null as unknown }
  const reader = r.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => {})
        return { tooLarge: true, data: null as unknown }
      }
      chunks.push(value)
    }
  } catch {
    return { tooLarge: false, data: null as unknown }
  }
  const merged = Buffer.concat(chunks)
  try {
    return { tooLarge: false, data: JSON.parse(merged.toString("utf8")) as unknown }
  } catch {
    return { tooLarge: false, data: null as unknown }
  }
}
export async function recordEvent(
  r: Request,
  event: EventType,
  path: string,
  target = "",
  from = "",
) {
  if (!shouldTrack(r)) return
  const ua = (r.headers.get("user-agent") || "").slice(0, 450)
  const { error } = await db()
    .from("analytics_events")
    .insert({
      visitor: digest("visit:" + remote(r) + "|" + ua),
      event,
      path,
      target,
      referrer: referrer(from),
      ...classify(ua),
      ...geo(r),
    })
  if (error) throw new Error("Analytics write failed")
}
