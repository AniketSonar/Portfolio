import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { current } from "@/lib/server/db"
import { identity } from "@/lib/server/guard"

export const dynamic = "force-dynamic"

let cachedPdf: { bytes: Uint8Array; etag: string } | null = null

async function loadResume() {
  if (cachedPdf) return cachedPdf
  const buf = await readFile(path.join(process.cwd(), "assets", "Aniket_Sonar_MCA.pdf"))
  cachedPdf = {
    bytes: new Uint8Array(buf),
    etag: '"' + createHash("sha256").update(buf).digest("hex").slice(0, 32) + '"',
  }
  return cachedPdf
}

function matchesEtag(req: Request, etag: string) {
  const header = req.headers.get("if-none-match")
  if (!header) return false
  return header
    .split(",")
    .map((v) => v.trim())
    .some((v) => v === "*" || v === etag || v === `W/${etag}`)
}

export async function GET(req: Request) {
  const live = (await current()).resume === "/api/original-resume"
  if (!live && !(await identity())) return new Response("Not found", { status: 404 })
  const pdf = await loadResume()
  const headers: HeadersInit = {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'inline; filename="Aniket_Sonar_MCA.pdf"',
    "Cache-Control": live ? "public, max-age=0, must-revalidate" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
    ETag: pdf.etag,
  }
  if (live && matchesEtag(req, pdf.etag)) return new Response(null, { status: 304, headers })
  return new Response(pdf.bytes.slice(), { headers })
}
