import { notFound, redirect } from "next/navigation"
import { identity } from "@/lib/server/guard"
import { revision, tracking } from "@/lib/server/db"
import { mailReady } from "@/lib/server/mail"
import { Console } from "@/components/admin/console"
export default async function Page({ params }: { params: Promise<{ tab?: string[] }> }) {
  const user = await identity()
  if (!user) redirect("/admin/login")
  const segments = (await params).tab || []
  const tab = segments[0] || "overview"
  if (
    segments.length > 1 ||
    !["overview", "content", "analytics", "messages", "settings"].includes(tab)
  )
    notFound()
  const version = tab === "content" ? await revision() : null
  return (
    <Console email={user.email} tab={tab} version={version} mail={mailReady} tracking={tracking} />
  )
}
