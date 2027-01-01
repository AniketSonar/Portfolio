"use client"
import { useState } from "react"
import { RefreshCw, Trash2, Reply } from "lucide-react"
import { timestamp, type Message } from "@/lib/model"
import { Button } from "../ui/button"
import { useData, request, reason } from "./api"
export default function Inbox({ mail }: { mail: boolean }) {
  const [unread, setUnread] = useState(false),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(false),
    [info, setInfo] = useState("")
  const { data, error, refresh } = useData<{ items: Message[]; count: number }>(
    "messages?page=" + page + "&unread=" + unread,
  )
  async function act(id: string, operation: string) {
    if (operation === "delete" && !confirm("Permanently delete this message from the inbox?")) return
    setBusy(true)
    setInfo("")
    try {
      const result = await request<{ status?: string }>("message", { id, operation })
      if (result.status) setInfo("Notification status · " + result.status)
      if (
        page > 0 &&
        data?.items.length === 1 &&
        (operation === "delete" || (operation === "read" && unread))
      )
        setPage(page - 1)
      else refresh()
    } catch (e) {
      setInfo(reason(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="stacked">
      {!mail && <p className="setup">Gmail is not configured. New submissions are stored here.</p>}
      <div className="between">
        <label className="check">
          <input
            type="checkbox"
            checked={unread}
            onChange={(e) => {
              setUnread(e.target.checked)
              setPage(0)
            }}
          />
          Unread only
        </label>
        <div className="row">
          {data && <p>{data.count} messages</p>}
          <button className="square" onClick={refresh} aria-label="Refresh inbox">
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {info && <p role="status">{info}</p>}
      {!data && !error && <p>Loading inbox…</p>}
      {data?.count === 0 && (
        <div className="admin-box empty">
          {unread ? "You’re all caught up." : "Your inbox is empty."}
        </div>
      )}
      {data?.items.map((m) => (
        <article key={m.id} className={"admin-box message" + (!m.is_read ? " unread" : "")}>
          <div className="between">
            <h2>{m.subject}</h2>
            <span className="quiet">{timestamp(m.created_at)} IST</span>
          </div>
          <p>
            {m.name} · {m.email}
          </p>
          <p className="multiline">{m.message}</p>
          <div className="between">
            <span className="quiet">Notification · {m.mail_status}</span>
            <div className="row">
              <Button asChild variant="outline">
                <a href={"mailto:" + m.email + "?subject=" + encodeURIComponent("Re: " + m.subject)}>
                  <Reply size={16} />
                  Reply
                </a>
              </Button>
              <Button
                disabled={busy}
                variant="ghost"
                onClick={() => act(m.id, m.is_read ? "unread" : "read")}
              >
                Mark {m.is_read ? "unread" : "read"}
              </Button>
              {mail && m.mail_status !== "sent" && (
                <Button variant="ghost" disabled={busy} onClick={() => act(m.id, "retry")}>
                  Retry email
                </Button>
              )}
              <button
                className="square danger"
                disabled={busy}
                aria-label="Delete message"
                onClick={() => act(m.id, "delete")}
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        </article>
      ))}
      {data && data.count > 20 && (
        <div className="between">
          <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          Page {page + 1}
          <Button
            variant="outline"
            disabled={(page + 1) * 20 >= data.count}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
