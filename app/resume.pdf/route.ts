import { NextResponse } from "next/server"
import { current } from "@/lib/server/db"

export const dynamic = "force-dynamic"

export async function GET(req: Request) {
  const site = await current()
  const target = new URL(site.resume, req.url)
  return NextResponse.redirect(target, {
    status: 307,
    headers: { "Cache-Control": "private, no-store" },
  })
}
