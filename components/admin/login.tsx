"use client"
import { useState } from "react"
import { ArrowLeft, KeyRound, Eye, EyeOff } from "lucide-react"
import { Button } from "../ui/button"
import { request, reason } from "./api"

export function Login({ configured }: { configured: boolean }) {
  const [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [reveal, setReveal] = useState(false)
  return (
    <main className="auth-page">
      <div className="auth-form">
        <a className="quiet back" href="/">
          <ArrowLeft size={16} />
          Back to portfolio
        </a>
        <h1>
          Admin sign in<span>.</span>
        </h1>
        {!configured && (
          <div className="setup">
            <strong>Local preview</strong>
            <p>
              Complete the Supabase setup in README.md to enable sign-in. There is no default
              password.
            </p>
          </div>
        )}
        <form
          className="fields"
          onSubmit={async (e) => {
            e.preventDefault()
            setSaving(true)
            setError("")
            try {
              await request("login", Object.fromEntries(new FormData(e.currentTarget)))
              location.replace("/admin")
            } catch (err) {
              setError(reason(err))
              setSaving(false)
            }
          }}
        >
          <label>
            Email address
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              disabled={!configured}
            />
          </label>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password">
              <input
                id="password"
                type={reveal ? "text" : "password"}
                name="password"
                required
                autoComplete="current-password"
                disabled={!configured}
              />
              <button
                className="square"
                type="button"
                onClick={() => setReveal(!reveal)}
                aria-label={reveal ? "Hide password" : "Show password"}
              >
                {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <div role="alert">{error}</div>}
          <Button disabled={!configured || saving}>
            <KeyRound size={18} />
            {saving ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  )
}
