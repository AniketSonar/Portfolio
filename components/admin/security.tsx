"use client"
import { useState } from "react"
import { timestamp, type Audit } from "@/lib/model"
import { Button } from "../ui/button"
import { request, useData, reason } from "./api"
export default function Security({ email }: { email: string }) {
  const { data, error } = useData<Audit[]>("audit")
  const [feedback, setFeedback] = useState(""),
    [busy, setBusy] = useState(false)
  async function act(path: string, payload: unknown) {
    setBusy(true)
    setFeedback("")
    try {
      await request(path, payload)
      location.replace("/admin/login")
    } catch (e) {
      setFeedback(reason(e))
      setBusy(false)
    }
  }
  return (
    <div className="stacked">
      <section className="admin-box stacked">
        <h2>Signed in as {email}</h2>
        <p>Sessions expire within an hour. Changing the password signs you out on every device.</p>
        <form
          className="fields"
          onSubmit={(e) => {
            e.preventDefault()
            const values = Object.fromEntries(new FormData(e.currentTarget))
            if (values.password !== values.confirm) return setFeedback("Passwords must match.")
            act("password", { current: values.current, password: values.password })
          }}
        >
          <label>
            Current password
            <input type="password" autoComplete="current-password" name="current" required />
          </label>
          <div className="pair">
            <label>
              New password · 12 characters minimum
              <input
                type="password"
                autoComplete="new-password"
                name="password"
                required
                minLength={12}
                maxLength={72}
              />
            </label>
            <label>
              Confirm password
              <input type="password" name="confirm" autoComplete="new-password" required />
            </label>
          </div>
          {feedback && <p role="alert">{feedback}</p>}
          <div className="row">
            <Button disabled={busy}>Change password</Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (confirm("Sign out on every device, including this one?")) act("revoke", {})
              }}
            >
              Sign out everywhere
            </Button>
          </div>
        </form>
      </section>
      <section className="admin-box">
        <h2>Admin activity</h2>
        {error && <p role="alert">{error}</p>}
        {data?.map((a, i) => (
          <div className="between log" key={i}>
            <span>{a.action}</span>
            <span className="quiet">{timestamp(a.created_at)} IST</span>
          </div>
        ))}
      </section>
    </div>
  )
}
