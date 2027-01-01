"use client"
import { useState } from "react"
import dynamic from "next/dynamic"
import { ChartColumn, Globe, LayoutDashboard, LogOut, Mail, PenLine, ShieldCheck } from "lucide-react"
import type { Portfolio } from "@/lib/model"
import { Theme } from "../chrome"
import { request, reason } from "./api"
const Editor = dynamic(() => import("./editor"))
const Analytics = dynamic(() => import("./analytics"))
const Inbox = dynamic(() => import("./inbox"))
const Security = dynamic(() => import("./security"))
const tabs = [
  { id: "overview", icon: LayoutDashboard, label: "Overview" },
  { id: "content", icon: PenLine, label: "Content" },
  { id: "analytics", icon: ChartColumn, label: "Analytics" },
  { id: "messages", icon: Mail, label: "Messages" },
  { id: "settings", icon: ShieldCheck, label: "Security" },
]
export function Console({
  email,
  tab,
  version,
  mail,
  tracking,
}: {
  email: string
  tab: string
  version: { content: Portfolio; id: number } | null
  mail: boolean
  tracking: boolean
}) {
  const [error, setError] = useState("")
  return (
    <div className="console">
      <aside>
        <a href="/admin" className="studio">
          Portfolio<span> / </span>Admin
        </a>
        <div className="side-links">
          {tabs.map(({ id, icon: Icon, label }) => (
            <a
              key={id}
              href={id === "overview" ? "/admin" : "/admin/" + id}
              aria-current={tab === id ? "page" : undefined}
            >
              <Icon size={19} />
              {label}
            </a>
          ))}
        </div>
        <div className="account">
          <span>{email}</span>
          <button
            onClick={async () => {
              try {
                await request("logout", {})
                location.replace("/admin/login")
              } catch (e) {
                setError(reason(e))
              }
            }}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
      <main className="panel">
        <div className="panel-top">
          <h1>{tabs.find((t) => t.id === tab)?.label}</h1>
          <div className="row">
            <Theme />
            <a target="_blank" rel="noreferrer" href="/" className="inline-link">
              <Globe size={16} />
              View site
            </a>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {version && <Editor version={version} />}
        {(tab === "overview" || tab === "analytics") && (
          <Analytics full={tab === "analytics"} tracking={tracking} mail={mail} />
        )}
        {tab === "messages" && <Inbox mail={mail} />}
        {tab === "settings" && <Security email={email} />}
      </main>
    </div>
  )
}
