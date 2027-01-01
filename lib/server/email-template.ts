import type { Message } from "../model"

export const SENDER_DISPLAY_NAME = "Aniket Sonar | Portfolio"

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

export function singleLine(value: string) {
  return value.replace(/[\r\n\u0000]+/g, " ").trim()
}

export function isSafeEmail(value: string) {
  const cleaned = singleLine(value)
  return (
    cleaned.length > 0 &&
    cleaned.length <= 200 &&
    !/[\s<>]/.test(cleaned) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)
  )
}

export function formatIst(iso?: string) {
  const date = iso ? new Date(iso) : new Date()
  if (Number.isNaN(date.getTime())) return "Unavailable"
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(date) + " IST"
  )
}

export function buildAdminInboxUrl(siteUrl?: string) {
  const raw = (siteUrl || "http://localhost:3000").trim()
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return ""
    return parsed.origin + "/admin/messages"
  } catch {
    return ""
  }
}

export function buildMailtoUrl(email: string, subject: string) {
  const cleanEmail = singleLine(email)
  if (!isSafeEmail(cleanEmail)) return ""
  const encodedEmail = encodeURIComponent(cleanEmail).replace(/%40/gi, "@")
  const cleanSubject = singleLine(subject).slice(0, 140)
  return `mailto:${encodedEmail}?subject=${encodeURIComponent("Re: " + cleanSubject)}`
}

export function buildContactEmail(item: Message, siteUrl?: string) {
  const name = singleLine(item.name || "Unknown")
  const rawEmail = singleLine(item.email || "")
  const emailValid = isSafeEmail(rawEmail)
  const subjectText = singleLine(item.subject || "Portfolio enquiry")
  const rawMessage = String(item.message || "")
  const ref = singleLine(item.id || "unavailable")
  const received = formatIst(item.created_at)
  const emailSubject = `[Portfolio] New enquiry: ${subjectText}`
  const replyTo = emailValid ? rawEmail : undefined
  const mailtoUrl = emailValid ? buildMailtoUrl(rawEmail, subjectText) : ""
  const inboxUrl = buildAdminInboxUrl(siteUrl)

  const escName = escapeHtml(name)
  const escEmail = escapeHtml(rawEmail || "Invalid address")
  const escSubject = escapeHtml(subjectText)
  const escReceived = escapeHtml(received)
  const escRef = escapeHtml(ref)
  const escMessageHtml = escapeHtml(rawMessage).replace(/\r\n|\r|\n/g, "<br />")

  const replyButton = mailtoUrl
    ? `<td style="padding:0 10px 10px 0;">
        <a href="${escapeHtml(mailtoUrl)}" style="display:inline-block;background-color:#087f8c;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;font-weight:700;line-height:1;text-decoration:none;padding:13px 20px;border-radius:8px;">Reply to sender</a>
      </td>`
    : ""

  const inboxButton = inboxUrl
    ? `<td style="padding:0 0 10px 0;">
        <a href="${escapeHtml(inboxUrl)}" style="display:inline-block;background-color:#ffffff;color:#0c233d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;font-weight:700;line-height:1;text-decoration:none;padding:12px 20px;border-radius:8px;border:1px solid #0c233d;">Open admin inbox</a>
      </td>`
    : ""

  const emailCell = mailtoUrl
    ? `<a href="${escapeHtml(mailtoUrl)}" style="color:#087f8c;text-decoration:none;font-weight:600;">${escEmail}</a>`
    : `<span style="color:#435974;">${escEmail}</span>`

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(emailSubject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f8fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0c233d;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f8fb;width:100%;margin:0;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #dce7ef;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="background-color:#0c233d;padding:24px 28px;border-bottom:3px solid #40e4e1;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="44" valign="middle" style="padding-right:12px;">
                    <div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:10px;background-color:#133252;border:1px solid #40e4e1;color:#40e4e1;font-size:16px;font-weight:800;letter-spacing:-0.5px;">AS</div>
                  </td>
                  <td valign="middle">
                    <div style="color:#ffffff;font-size:17px;font-weight:700;line-height:1.25;">Aniket Sonar</div>
                    <div style="color:#9fc2da;font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;margin-top:2px;">Portfolio Contact</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 6px 0;color:#0c233d;font-size:22px;font-weight:700;line-height:1.3;">New contact enquiry</h1>
              <p style="margin:0 0 22px 0;color:#536981;font-size:14px;line-height:1.5;">You received a new message through your portfolio contact form.</p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #dce7ef;border-radius:10px;margin-bottom:22px;background-color:#fbfdfe;">
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e7eff5;width:110px;color:#536981;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;vertical-align:top;">From</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e7eff5;color:#0c233d;font-size:14px;font-weight:600;word-break:break-word;">${escName}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e7eff5;width:110px;color:#536981;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;vertical-align:top;">Email</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e7eff5;font-size:14px;word-break:break-all;">${emailCell}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e7eff5;width:110px;color:#536981;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;vertical-align:top;">Subject</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e7eff5;color:#0c233d;font-size:14px;font-weight:600;word-break:break-word;">${escSubject}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;width:110px;color:#536981;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;vertical-align:top;">Received</td>
                  <td style="padding:12px 16px;color:#435974;font-size:13px;font-weight:500;">${escReceived}</td>
                </tr>
              </table>

              <div style="margin:0 0 8px 0;color:#536981;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Message</div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;">
                <tr>
                  <td style="background-color:#f4f9fc;border-left:4px solid #087f8c;border-radius:0 8px 8px 0;padding:16px 18px;color:#0c233d;font-size:15px;line-height:1.65;overflow-wrap:anywhere;word-break:break-word;">
                    ${escMessageHtml}
                  </td>
                </tr>
              </table>

              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:6px;">
                <tr>
                  ${replyButton}
                  ${inboxButton}
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f7fafc;padding:16px 28px;border-top:1px solid #e7eff5;">
              <p style="margin:0 0 4px 0;color:#536981;font-size:12px;line-height:1.5;">This message is saved privately in your authenticated admin inbox.</p>
              <p style="margin:0;color:#7a8fa5;font-size:11px;line-height:1.5;word-break:break-all;">Message reference: ${escRef}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  const text = [
    "ANIKET SONAR — PORTFOLIO CONTACT",
    "New contact enquiry",
    "",
    `From:     ${name}`,
    `Email:    ${rawEmail || "Invalid address"}`,
    `Subject:  ${subjectText}`,
    `Received: ${received}`,
    "",
    "Message:",
    "----------------------------------------",
    rawMessage,
    "----------------------------------------",
    "",
    ...(mailtoUrl ? [`Reply to sender: ${mailtoUrl}`] : []),
    ...(inboxUrl ? [`Open admin inbox: ${inboxUrl}`] : []),
    "",
    `Message reference: ${ref}`,
  ].join("\n")

  return {
    subject: emailSubject,
    replyTo,
    html,
    text,
    mailtoUrl,
    inboxUrl,
  }
}
