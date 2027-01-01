import { existsSync } from "node:fs"
import { loadEnvFile } from "node:process"
import { createClient } from "@supabase/supabase-js"
import nodemailer from "nodemailer"
if (existsSync(".env.local")) loadEnvFile(".env.local")
const env = process.env
let failed = false
const report = (ok, label) => {
  console.log((ok ? "OK    " : "CHECK ") + label)
  if (!ok) failed = true
}
const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_USER_ID",
  "ANALYTICS_SECRET",
]
for (const k of required) report(Boolean(env[k]?.trim()), k)
report((env.ANALYTICS_SECRET || "").length >= 32, "ANALYTICS_SECRET is at least 32 characters")
report(/^[0-9a-f-]{36}$/i.test(env.ADMIN_USER_ID || ""), "Admin UUID format")
report(
  /^https:\/\/[a-zA-Z0-9-]+\.supabase\.co\/?$/.test(env.NEXT_PUBLIC_SUPABASE_URL || ""),
  "Hosted Supabase project URL",
)
if (failed) {
  console.log(
    "Copy .env.example to .env.local and complete the settings above. No network requests were made.",
  )
  process.exit(1)
}
const opts = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
const api = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, opts)
const pub = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opts)
try {
  const owner = await api.auth.admin.getUserById(env.ADMIN_USER_ID)
  report(!owner.error && Boolean(owner.data.user?.email_confirmed_at), "Confirmed admin account")
  const assets = await api.storage.getBucket("portfolio-assets")
  report(!assets.error && assets.data?.public === false, "Private portfolio-assets bucket")
  const stats = await api.rpc("portfolio_stats", { p_days: 1 })
  report(!stats.error && stats.data?.series?.length === 1, "Analytics function")
  const rows = await api.from("portfolio_revisions").select("id").limit(1)
  report(!rows.error, "Content table")
  const denied = await pub.from("contact_messages").select("id").limit(1)
  report(denied.status === 401 || denied.status === 403, "No anonymous message access")
  const authConfig = await fetch(
    env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/settings",
    { headers: { apikey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY } },
  )
  const config = await authConfig.json()
  report(authConfig.ok && config.disable_signup === true, "Public sign-ups disabled")
} catch {
  report(false, "Could not reach Supabase. Check keys, URL and network.")
}
if (!env.SMTP_USER || !env.SMTP_PASS || !env.CONTACT_RECEIVER_EMAIL) {
  report(false, "Gmail not configured. Messages can still be stored.")
} else if (
  (env.SMTP_HOST || "smtp.gmail.com") !== "smtp.gmail.com" ||
  !["465", "587"].includes(env.SMTP_PORT || "465")
) {
  report(false, "This check supports smtp.gmail.com on 465 or 587.")
} else {
  const port = Number(env.SMTP_PORT || 465)
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS.replace(/\s/g, "") },
    connectionTimeout: 8000,
    greetingTimeout: 6000,
    socketTimeout: 10000,
  })
  try {
    await transport.verify()
    report(true, "SMTP sign-in from this machine. No email sent.")
  } catch {
    report(false, "Gmail SMTP connection and app password")
  } finally {
    transport.close()
  }
}
if (failed) process.exitCode = 1
