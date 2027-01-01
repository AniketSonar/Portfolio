import { redirect } from "next/navigation"
import { identity } from "@/lib/server/guard"
import { ready } from "@/lib/server/db"
import { Login } from "@/components/admin/login"
export default async function Page() {
  if (await identity()) redirect("/admin")
  return <Login configured={ready} />
}
