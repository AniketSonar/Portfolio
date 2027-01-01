import "server-only"
import { createClient } from "@supabase/supabase-js"
import { cache } from "react"
import { unstable_cache } from "next/cache"
import { contentSchema } from "../model"
import { initial } from "../defaults"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const owner = process.env.ADMIN_USER_ID
export const ready = !!(
  url &&
  secret &&
  anon &&
  owner &&
  (process.env.ANALYTICS_SECRET || "").length >= 32
)
export const origin = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === "production"
    ? "https://aniketsonar.vercel.app"
    : "http://localhost:3000")
).replace(/\/$/, "")
export const isPreview = process.env.VERCEL_ENV === "preview"
export const tracking = ready && process.env.ANALYTICS_ENABLED !== "false"
const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      fetch(input, { ...init, cache: "no-store" }),
  },
}
const makeClient = (key: string) => createClient(url!, key, options)
let cachedDb: { key: string; client: ReturnType<typeof makeClient> } | null = null
export const db = () => {
  const key = `${url || ""}:${secret || ""}`
  if (cachedDb && cachedDb.key === key) return cachedDb.client
  const client = makeClient(secret!)
  cachedDb = { key, client }
  return client
}
export const signInClient = () => makeClient(anon!)
export const adminId = owner
export async function revision(id?: number) {
  if (!ready) return { id: 0, content: initial, createdAt: "" }
  let q = db().from("portfolio_revisions").select("id,content,created_at")
  if (id) q = q.eq("id", id)
  const { data, error } = await q.order("id", { ascending: false }).limit(1).maybeSingle()
  if (error) throw new Error("Portfolio database unavailable")
  if (id && !data) throw new Error("Missing revision")
  return data
    ? {
        id: Number(data.id),
        content: contentSchema.parse(data.content),
        createdAt: String(data.created_at || ""),
      }
    : { id: 0, content: initial, createdAt: "" }
}
export const currentMeta = cache(
  unstable_cache(
    async () => {
      const r = await revision()
      return { content: r.content, updatedAt: r.createdAt }
    },
    ["portfolio-meta-v2", ready ? url! : "local-preview"],
    { tags: ["portfolio"], revalidate: 120 },
  ),
)
export const current = cache(async () => (await currentMeta()).content)
export async function audit(action: string) {
  await db().from("portfolio_audit").insert({ action })
}
