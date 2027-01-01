import { createHash } from "node:crypto"
import { db, ready, current } from "@/lib/server/db"
import { identity } from "@/lib/server/guard"

export const dynamic = "force-dynamic"

const MAX_CACHE_ENTRIES = 24
const MAX_CACHE_BYTES = 32 * 1024 * 1024
type CachedAsset = { bytes: Buffer; etag: string; contentType: string }
const assetCache = new Map<string, CachedAsset>()
let cachedBytes = 0

function remember(key: string, entry: CachedAsset) {
  if (entry.bytes.byteLength > MAX_CACHE_BYTES) return
  const prev = assetCache.get(key)
  if (prev) {
    cachedBytes -= prev.bytes.byteLength
    assetCache.delete(key)
  }
  while (assetCache.size >= MAX_CACHE_ENTRIES || cachedBytes + entry.bytes.byteLength > MAX_CACHE_BYTES) {
    const oldestKey = assetCache.keys().next().value
    if (!oldestKey) break
    const oldest = assetCache.get(oldestKey)
    if (oldest) cachedBytes -= oldest.bytes.byteLength
    assetCache.delete(oldestKey)
  }
  assetCache.set(key, entry)
  cachedBytes += entry.bytes.byteLength
}

function matchesEtag(req: Request, etag: string) {
  const header = req.headers.get("if-none-match")
  if (!header) return false
  return header
    .split(",")
    .map((v) => v.trim())
    .some((v) => v === "*" || v === etag || v === `W/${etag}`)
}

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const missing = () => new Response("Not found", { status: 404 })
  if (!ready || !/^[a-f0-9-]{36}\.(webp|pdf)$/.test(file)) return missing()
  const p = await current()
  const live = [
    p.profile.hero,
    p.profile.photo,
    p.resume,
    ...(p.settings.visible.includes("projects") ? p.projects.map((x) => x.image) : []),
  ].includes("/api/media/" + file)
  if (!live && !(await identity())) {
    const stale = assetCache.get(file)
    if (stale) {
      cachedBytes -= stale.bytes.byteLength
      assetCache.delete(file)
    }
    return missing()
  }
  const pdf = file.endsWith(".pdf")
  const contentType = pdf ? "application/pdf" : "image/webp"
  const headersFor = (etag: string): HeadersInit => ({
    "Content-Type": contentType,
    "Content-Disposition": pdf ? 'inline; filename="Resume.pdf"' : "inline",
    "Cache-Control": live ? "public, max-age=0, must-revalidate" : "private, no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
    "X-Content-Type-Options": "nosniff",
    ETag: etag,
  })
  let entry = live ? assetCache.get(file) : undefined
  if (entry) {
    // Move to most-recently-used position.
    assetCache.delete(file)
    assetCache.set(file, entry)
  } else {
    const { data, error } = await db().storage.from("portfolio-assets").download(file)
    if (error || !data) return missing()
    const bytes = Buffer.from(await data.arrayBuffer())
    const etag = '"' + createHash("sha256").update(bytes).digest("hex").slice(0, 32) + '"'
    entry = { bytes, etag, contentType }
    if (live) remember(file, entry)
  }
  const headers = headersFor(entry.etag)
  if (live && matchesEtag(req, entry.etag)) return new Response(null, { status: 304, headers })
  return new Response(new Uint8Array(entry.bytes), { headers })
}
