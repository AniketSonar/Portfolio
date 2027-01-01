"use client"
import { useState, type FormEvent } from "react"
import { Mail, Phone, MapPin, Send, CheckCircle2, ArrowUpRight } from "lucide-react"
import { FiGithub, FiLinkedin } from "react-icons/fi"
import type { Portfolio } from "@/lib/model"
import { Button } from "./ui/button"
import { optedOut } from "./chrome"

const phoneHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "")
const mapsHref = (location: string) => {
  const query = /^pune,\s*india$/i.test(location.trim())
    ? "Pune, Maharashtra, India"
    : location.trim()
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(query).replace(/%20/g, "+")
  )
}

type ContactErrors = Partial<Record<"name" | "email" | "subject" | "message", string>>

function validate(values: {
  name: string
  email: string
  subject: string
  message: string
  website: string
}): ContactErrors {
  const errors: ContactErrors = {}
  if (!values.name) errors.name = "Required"
  else if (values.name.length > 90) errors.name = "Too long"
  else if (/[\r\n]/.test(values.name)) errors.name = "Use a single line"

  if (!values.email || values.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    errors.email = "Enter a valid email"

  if (!values.subject) errors.subject = "Required"
  else if (values.subject.length > 140) errors.subject = "Too long"
  else if (/[\r\n]/.test(values.subject)) errors.subject = "Use a single line"

  if (values.message.length < 10) errors.message = "Write at least 10 characters"
  else if (values.message.length > 4000) errors.message = "Too long"

  return errors
}

export function ContactForm({ profile: p }: { profile: Portfolio["profile"] }) {
  const [errors, setErrors] = useState<ContactErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState("")
  const [ok, setOk] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const values = {
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      subject: String(fd.get("subject") || "").trim(),
      message: String(fd.get("message") || "").trim(),
      website: String(fd.get("website") || ""),
    }
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setFeedback("")
    setIsSubmitting(true)
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, optOut: optedOut(), path: window.location.pathname }),
      })
      const data = await r.json()
      if (!r.ok) {
        setFeedback(data.error)
        return
      }
      form.reset()
      setErrors({})
      setOk(true)
    } catch {
      setFeedback("I couldn’t receive this message. Please use the email link.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="contact" className="contact band">
      <div className="wrap split">
        <div>
          <h2>{p.contactHeading}</h2>
          <p>{p.contactIntro}</p>
          <ul className="contact-list" aria-label="Contact details">
            <li>
              <Mail size={22} strokeWidth={2} aria-hidden="true" />
              <a className="inline-link" data-event="email" href={"mailto:" + p.email}>
                {p.email}
              </a>
            </li>
            {p.phone && (
              <li>
                <Phone size={22} strokeWidth={2} aria-hidden="true" />
                <a className="inline-link" href={phoneHref(p.phone)}>
                  {p.phone}
                </a>
              </li>
            )}
            {p.location && (
              <li>
                <MapPin size={22} strokeWidth={2} aria-hidden="true" />
                <a
                  className="inline-link"
                  href={mapsHref(p.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {p.location} <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            )}
            {p.github && (
              <li>
                <FiGithub size={22} strokeWidth={2} aria-hidden="true" />
                <a
                  className="inline-link"
                  data-event="github"
                  href={p.github}
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            )}
            {p.linkedin && (
              <li>
                <FiLinkedin size={22} strokeWidth={2} aria-hidden="true" />
                <a
                  className="inline-link"
                  data-event="linkedin"
                  href={p.linkedin}
                  target="_blank"
                  rel="noreferrer"
                >
                  LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            )}
          </ul>
        </div>
        {ok ? (
          <div role="status" className="notice">
            <CheckCircle2 />
            <h3>Message received</h3>
            <p>Thanks for getting in touch. Your message is in my inbox.</p>
            <Button type="button" variant="outline" onClick={() => setOk(false)}>
              Send another message
            </Button>
          </div>
        ) : (
          <form className="fields" onSubmit={submit} noValidate>
            <div className="pair">
              {(["name", "email"] as const).map((k) => (
                <label key={k}>
                  {k === "name" ? "Your name" : "Email address"}
                  <input
                    name={k}
                    type={k === "name" ? "text" : "email"}
                    autoComplete={k}
                    maxLength={k === "name" ? 90 : 200}
                    required
                  />
                  {errors[k] && <span role="alert">{errors[k]}</span>}
                </label>
              ))}
            </div>
            <label>
              Subject
              <input name="subject" maxLength={140} required />
              {errors.subject && <span role="alert">{errors.subject}</span>}
            </label>
            <label>
              Message
              <textarea name="message" rows={5} maxLength={4000} required />
              {errors.message && <span role="alert">{errors.message}</span>}
            </label>
            <input
              name="website"
              aria-hidden="true"
              tabIndex={-1}
              autoComplete="off"
              className="trap"
              defaultValue=""
            />
            {feedback && <p role="alert">{feedback}</p>}
            <div className="row">
              <Button disabled={isSubmitting}>
                <Send size={17} />
                {isSubmitting ? "Sending…" : "Send message"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
