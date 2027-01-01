import "server-only"
import nodemailer from "nodemailer"
import type { Message } from "../model"
import { db, origin } from "./db"
import { buildContactEmail, SENDER_DISPLAY_NAME } from "./email-template"

export const mailReady = !!(
  process.env.SMTP_USER &&
  process.env.SMTP_PASS &&
  process.env.CONTACT_RECEIVER_EMAIL
)
export async function deliver(item: Message) {
  let status: Message["mail_status"] = "unconfigured"
  if (mailReady) {
    const port = Number(process.env.SMTP_PORT || 465)
    const mail = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      requireTLS: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS!.replace(/\s/g, "") },
      connectionTimeout: 8000,
      greetingTimeout: 6000,
      socketTimeout: 10000,
      disableFileAccess: true,
      disableUrlAccess: true,
    })
    const email = buildContactEmail(item, origin)
    try {
      await mail.sendMail({
        from: { name: SENDER_DISPLAY_NAME, address: process.env.SMTP_USER! },
        to: process.env.CONTACT_RECEIVER_EMAIL!,
        ...(email.replyTo ? { replyTo: email.replyTo } : {}),
        subject: email.subject,
        text: email.text,
        html: email.html,
      })
      status = "sent"
    } catch {
      status = "failed"
    } finally {
      mail.close()
    }
  }
  const { error } = await db()
    .from("contact_messages")
    .update({ mail_status: status })
    .eq("id", item.id)
  return error ? "pending" : status
}
