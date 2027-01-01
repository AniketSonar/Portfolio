import { createHmac } from "node:crypto"
export function fingerprint(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex")
}
export function referrer(s: string) {
  try {
    return new URL("https://" + s).hostname === s && /^[a-z0-9.-]+$/.test(s) ? s : "Direct"
  } catch {
    return "Direct"
  }
}
export function classify(ua: string) {
  const device = /iPad|tablet|Android(?!.*Mobile)/i.test(ua)
    ? "Tablet"
    : /Mobile|iPhone|Android/i.test(ua)
      ? "Mobile"
      : "Desktop"
  const os = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad/i.test(ua)
      ? "iOS"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac OS/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Other"
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /OPR/i.test(ua)
      ? "Opera"
      : /Firefox|FxiOS/i.test(ua)
        ? "Firefox"
        : /Chrome|CriOS/i.test(ua)
          ? "Chrome"
          : /Safari/i.test(ua)
            ? "Safari"
            : "Other"
  return { device, os, browser }
}
export function geo(req: Request) {
  const country = req.headers.get("x-vercel-ip-country") || ""
  let city = ""
  try {
    city = decodeURIComponent(req.headers.get("x-vercel-ip-city") || "")
      .replaceAll("+", " ")
      .slice(0, 75)
  } catch {}
  return { country: /^[A-Z]{2}$/.test(country) ? country : "Unknown", city: city || "Unknown" }
}
