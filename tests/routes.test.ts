import assert from "node:assert/strict"
import { test, after, before } from "node:test"
import nodemailer from "nodemailer"
import { randomUUID } from "node:crypto"
import { initial } from "../lib/defaults"

const owner = randomUUID()
const other = randomUUID()
const savedFetch = globalThis.fetch
const settings = {
  NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.example.org",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-publishable",
  SUPABASE_SERVICE_ROLE_KEY: "test-server",
  ADMIN_USER_ID: owner,
  ANALYTICS_SECRET: randomUUID(),
  SMTP_USER: "sender@example.org",
  SMTP_PASS: randomUUID(),
  CONTACT_RECEIVER_EMAIL: "receiver@example.org",
}
Object.assign(process.env, settings)
const account = (id: string) => ({
  id,
  email: "test@example.org",
  aud: "authenticated",
  role: "authenticated",
  created_at: new Date().toISOString(),
})
let formOpen = true
let currentID = owner
let allocated = false
let delivery = "pending"
let stored = false
let permit = true
const message = {
  name: "Test sender",
  email: "applicant@example.org",
  subject: "A test",
  message: "A message that is long enough",
  website: "",
}
before(() => {
  globalThis.fetch = async (url, options) => {
    const path = new URL(String(url)).pathname
    const method = options?.method?.toUpperCase()
    if (path.endsWith("/rpc/portfolio_allow")) return Response.json(permit)
    if (path.endsWith("/auth/v1/token"))
      return Response.json({
        access_token: randomUUID(),
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: randomUUID(),
        user: account(currentID),
      })
    if (path.endsWith("/auth/v1/logout")) return new Response(null, { status: 204 })
    if (path.endsWith("/portfolio_sessions")) {
      allocated = true
      return new Response(null, { status: 201 })
    }
    if (path.endsWith("/contact_messages") && method === "POST") {
      stored = true
      return Response.json({ ...message, id: randomUUID() }, { status: 201 })
    }
    if (path.endsWith("/contact_messages") && method === "PATCH") {
      delivery = JSON.parse(String(options?.body)).mail_status
      return new Response(null, { status: 204 })
    }
    if (path.endsWith("/portfolio_audit") || path.endsWith("/analytics_events"))
      return new Response(null, { status: 201 })
    if (path.endsWith("/portfolio_revisions"))
      return Response.json(
        formOpen
          ? []
          : [
              {
                id: 1,
                content: { ...initial, settings: { ...initial.settings, visible: ["projects"] } },
              },
            ],
      )
    throw new Error("No external requests allowed in offline tests")
  }
})
after(() => {
  globalThis.fetch = savedFetch
})
const make = (data: unknown, origin = "https://portfolio.test") =>
  new Request("https://portfolio.test/api/test", {
    method: "POST",
    headers: { host: "portfolio.test", origin, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
const login = async () => {
  const { POST } = await import("../app/api/admin/[action]/route")
  return POST(make({ email: "test@example.org", password: "example-only" }), {
    params: Promise.resolve({ action: "login" }),
  })
}
test("a cross-origin contact write is refused", async () => {
  const { POST } = await import("../app/api/contact/route")
  assert.equal((await POST(make(message, "https://different.example.org"))).status, 403)
})
test("the contact endpoint does not send a notification before saving the message", async (t) => {
  const { POST } = await import("../app/api/contact/route")
  stored = false
  const mail = t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (data: { to: string; replyTo: string }) => {
      assert.ok(stored)
      assert.equal(data.to, settings.CONTACT_RECEIVER_EMAIL)
      assert.equal(data.replyTo, message.email)
    },
    close: () => {},
  }))
  const r = await POST(make(message))
  assert.equal(r.status, 201)
  assert.equal(mail.mock.calls.length, 1)
  assert.equal(delivery, "sent")
})
test("SMTP failure leaves the message in the inbox for manual retry", async (t) => {
  const { POST } = await import("../app/api/contact/route")
  stored = false
  t.mock.method(nodemailer, "createTransport", () => ({
    sendMail: async () => {
      throw new Error("Offline test")
    },
    close: () => {},
  }))
  assert.equal((await POST(make(message))).status, 201)
  assert.ok(stored)
  assert.equal(delivery, "failed")
})
test("the login endpoint denies valid credentials belonging to a different Supabase user", async () => {
  allocated = false
  currentID = other
  const res = await login()
  assert.equal(res.status, 401)
  assert.equal(res.headers.get("set-cookie"), null)
  assert.equal(allocated, false)
})
test("owner login issues only an HTTP-only, strict, time-limited cookie", async () => {
  currentID = owner
  allocated = false
  const r = await login()
  assert.equal(r.status, 200)
  assert.ok(allocated)
  const cookie = r.headers.get("set-cookie") || ""
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /SameSite=strict/i)
  assert.match(cookie, /Max-Age=3600/i)
  assert.deepEqual(await r.json(), { ok: true })
})
test("a blocked login never allocates an owner session", async () => {
  permit = false
  allocated = false
  try {
    assert.equal((await login()).status, 429)
    assert.equal(allocated, false)
  } finally {
    permit = true
  }
})
test("switching off contact in the editor closes the API too", async () => {
  const { POST } = await import("../app/api/contact/route")
  stored = false
  formOpen = false
  try {
    assert.equal((await POST(make(message))).status, 404)
    assert.equal(stored, false)
  } finally {
    formOpen = true
  }
})
test("excluded analytics requests make zero Supabase calls", async () => {
  const { POST } = await import("../app/api/events/route")
  const prev = globalThis.fetch
  let calls = 0
  globalThis.fetch = async (url, init) => {
    calls++
    return prev(url, init)
  }
  try {
    for (const headers of [
      { DNT: "1" },
      { "Sec-GPC": "1" },
      { "User-Agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" },
    ] as Record<string, string>[]) {
      const req = new Request("https://portfolio.test/api/events", {
        method: "POST",
        headers: {
          host: "portfolio.test",
          origin: "https://portfolio.test",
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({ event: "view", path: "/", referrer: "", target: "" }),
      })
      assert.equal((await POST(req)).status, 204)
    }
    assert.equal(calls, 0)
  } finally {
    globalThis.fetch = prev
  }
})
test("malformed and honeypot contact submissions fail without hitting Supabase", async () => {
  const { POST } = await import("../app/api/contact/route")
  const prev = globalThis.fetch
  let calls = 0
  globalThis.fetch = async (url, init) => {
    calls++
    return prev(url, init)
  }
  try {
    assert.equal((await POST(make({ ...message, email: "not-an-email" }))).status, 400)
    assert.equal((await POST(make({ ...message, website: "bot-spam" }))).status, 400)
    assert.equal(calls, 0)
  } finally {
    globalThis.fetch = prev
  }
})
test("oversized contact body without Content-Length is rejected with 413", async () => {
  const { POST } = await import("../app/api/contact/route")
  const huge = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode("x".repeat(705000)))
      controller.close()
    },
  })
  const req = new Request("https://portfolio.test/api/contact", {
    method: "POST",
    headers: {
      host: "portfolio.test",
      origin: "https://portfolio.test",
      "Content-Type": "application/json",
    },
    body: huge,
    // @ts-expect-error duplex is required by Node fetch for streaming Request bodies
    duplex: "half",
  })
  assert.equal((await POST(req)).status, 413)
})
