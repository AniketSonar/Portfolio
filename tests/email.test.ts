import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildAdminInboxUrl,
  buildContactEmail,
  buildMailtoUrl,
  escapeHtml,
  SENDER_DISPLAY_NAME,
} from "../lib/server/email-template"
import type { Message } from "../lib/model"

const baseMessage: Message = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  name: "Priya Sharma",
  email: "priya.sharma@example.org",
  subject: "Frontend Engineer Role",
  message: "Hi Aniket,\n\nWe loved your Railway Delay Prediction project.\nAre you free to chat this week?",
  created_at: "2027-01-01T12:51:00.000Z",
  is_read: false,
  mail_status: "pending",
}

test("generates branded HTML and plain-text email with IST timestamp and action buttons", () => {
  const result = buildContactEmail(baseMessage, "https://aniket.example.com/")
  assert.equal(SENDER_DISPLAY_NAME, "Aniket Sonar | Portfolio")
  assert.equal(result.subject, "[Portfolio] New enquiry: Frontend Engineer Role")
  assert.equal(result.replyTo, "priya.sharma@example.org")
  assert.equal(result.inboxUrl, "https://aniket.example.com/admin/messages")
  assert.equal(
    result.mailtoUrl,
    "mailto:priya.sharma@example.org?subject=Re%3A%20Frontend%20Engineer%20Role",
  )

  assert.match(result.html, /#0c233d/i)
  assert.match(result.html, /#40e4e1/i)
  assert.match(result.html, /#087f8c/i)
  assert.match(result.html, />AS</)
  assert.match(result.html, /Aniket Sonar/)
  assert.match(result.html, /New contact enquiry/)
  assert.match(result.html, /Reply to sender/)
  assert.match(result.html, /Open admin inbox/)
  assert.match(result.html, /IST/)
  assert.match(result.html, /550e8400-e29b-41d4-a716-446655440000/)
  assert.match(result.html, /Hi Aniket,<br \/><br \/>We loved your Railway Delay Prediction project\./)
  assert.match(result.text, /From:\s+Priya Sharma/)
  assert.match(result.text, /Open admin inbox: https:\/\/aniket\.example\.com\/admin\/messages/)
})

test("escapes malicious HTML and neutralizes CRLF header injection", () => {
  const hostile: Message = {
    ...baseMessage,
    name: `<script>alert("xss")</script>\r\nBcc: evil@example.org`,
    subject: `Hello\r\nCc: bad@example.org <b>bold</b>`,
    message: `<img src=x onerror="alert(1)">\n'single' & "double"`,
  }
  const result = buildContactEmail(hostile, "https://aniket.example.com")
  assert.equal(result.subject.includes("\n"), false)
  assert.equal(result.subject.includes("\r"), false)
  assert.equal(result.html.includes("<script>"), false)
  assert.equal(result.html.includes("<img "), false)
  assert.equal(result.html.includes("<b>bold</b>"), false)
  assert.ok(result.html.includes("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"))
  assert.ok(result.html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"))
  assert.ok(result.html.includes("&#39;single&#39; &amp; &quot;double&quot;"))
})

test("rejects invalid sender emails and unsafe site URLs", () => {
  const invalid: Message = {
    ...baseMessage,
    email: `bad@example.org\r\nBcc: attacker@example.org`,
  }
  assert.equal(buildMailtoUrl("not-an-email", "Hi"), "")
  assert.equal(buildMailtoUrl("a b@example.org", "Hi"), "")
  assert.equal(buildAdminInboxUrl("javascript:alert(1)"), "")
  const result = buildContactEmail(invalid, "javascript:alert(1)")
  // CRLF is stripped by singleLine(), so invalid whitespace remains rejected
  assert.equal(result.replyTo, undefined)
  assert.equal(result.mailtoUrl, "")
  assert.equal(result.inboxUrl, "")
  assert.equal(result.html.includes("Reply to sender"), false)
  assert.equal(result.html.includes("Open admin inbox"), false)
})

test("handles long messages and special characters safely", () => {
  const longText = "A".repeat(4000) + "\n₹50,000 — C++ / Node.js & Next.js <16>"
  const result = buildContactEmail({ ...baseMessage, message: longText }, "https://aniket.example.com")
  assert.ok(result.html.includes("overflow-wrap:anywhere"))
  assert.ok(result.html.includes(escapeHtml("₹50,000 — C++ / Node.js & Next.js <16>")))
  assert.ok(result.text.includes("A".repeat(4000)))
})
