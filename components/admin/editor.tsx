"use client"
import { useEffect, useState } from "react"
import { ChevronUp, ChevronDown, Plus, Trash2, History, Check, Upload, X } from "lucide-react"
import * as Dialog from "@radix-ui/react-dialog"
import {
  contentSchema,
  sections,
  timestamp,
  type Portfolio,
  type Revision,
  type Section,
} from "@/lib/model"
import { Button } from "../ui/button"
import { request, reason, useData } from "./api"

const collections = [
  "projects",
  "skills",
  "experience",
  "education",
  "certifications",
  "achievements",
] as const
type Collection = (typeof collections)[number]
const tabs = ["profile", "media", ...collections, "settings"] as const
type Tab = (typeof tabs)[number]
const label = (key: string) => key[0].toUpperCase() + key.slice(1)
const names = {
  profile: "Profile",
  media: "Images & resume",
  settings: "Appearance & SEO",
  projects: "Projects",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  certifications: "Certifications",
  achievements: "Achievements",
}
const profileLabels = {
  name: "Display name",
  initials: "Logo initials",
  greeting: "Greeting",
  role: "Professional title",
  location: "Location",
  availability: "Availability (optional)",
  intro: "Short introduction",
  bio: "About me",
  email: "Public email",
  phone: "Phone number (optional)",
  github: "GitHub URL",
  linkedin: "LinkedIn URL",
  contactHeading: "Contact heading",
  contactIntro: "Contact introduction",
}
function Field({
  title,
  value,
  set,
  rows = 0,
}: {
  title: string
  value: string
  set: (v: string) => void
  rows?: number
}) {
  return (
    <label className="field">
      {title}
      {rows ? (
        <textarea rows={rows} value={value} onChange={(e) => set(e.target.value)} />
      ) : (
        <input value={value} onChange={(e) => set(e.target.value)} />
      )}
    </label>
  )
}
function move<T>(items: T[], i: number, j: number) {
  const a = items.slice()
  const [item] = a.splice(i, 1)
  a.splice(j, 0, item)
  return a
}
function Order({ i, count, swap }: { i: number; count: number; swap: (to: number) => void }) {
  return (
    <div className="order">
      <button
        type="button"
        className="square"
        aria-label="Move up"
        disabled={i === 0}
        onClick={() => swap(i - 1)}
      >
        <ChevronUp size={18} />
      </button>
      <button
        className="square"
        type="button"
        aria-label="Move down"
        disabled={i === count - 1}
        onClick={() => swap(i + 1)}
      >
        <ChevronDown size={18} />
      </button>
    </div>
  )
}
function Asset({
  name,
  url,
  set,
  pdf = false,
  reset = "",
}: {
  name: string
  url: string
  set: (v: string) => void
  pdf?: boolean
  reset?: string
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("")
  async function upload(file: File) {
    if (file.size > 4194304) {
      setError("Choose a file no larger than 4 MB.")
      return
    }
    setBusy(true)
    setError("")
    window.dispatchEvent(new Event("portfolio:upload-start"))
    const form = new FormData()
    form.set("file", file)
    form.set("kind", pdf ? "resume" : "image")
    try {
      const res = await request<{ url: string }>("upload", form)
      set(res.url)
    } catch (e) {
      setError(reason(e))
    } finally {
      setBusy(false)
      window.dispatchEvent(new Event("portfolio:upload-done"))
    }
  }
  return (
    <div className="asset">
      <div className="between">
        <strong>{name}</strong>
        {url && (
          <a className="inline-link" target="_blank" href={url} rel="noreferrer">
            Preview {pdf ? "PDF" : "image"}
          </a>
        )}
      </div>
      {url && !pdf && <img className="thumbnail" src={url} alt={name} />}
      <div className="row">
        <label className="file-pick">
          <Upload size={17} />
          {busy ? "Uploading…" : pdf ? "Choose PDF" : "Choose image"}
          <input
            aria-label={name}
            type="file"
            disabled={busy}
            accept={pdf ? "application/pdf" : "image/png,image/jpeg,image/webp"}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) upload(file)
            }}
          />
        </label>
        {url !== reset && (
          <Button variant="ghost" onClick={() => set(reset)}>
            {reset ? "Use original" : "Clear"}
          </Button>
        )}
      </div>
      {error && <span role="alert">{error}</span>}
    </div>
  )
}
function HistoryPicker({ restore }: { restore: (p: Portfolio) => void }) {
  const { data, error } = useData<Revision[]>("history")
  const [warning, setWarning] = useState("")
  return (
    <>
      <p className="quiet">
        Load a previous version into the editor, review it, then publish. This replaces unsaved
        changes.
      </p>
      {error && <p role="alert">{error}</p>}
      {warning && <p role="alert">{warning}</p>}
      {data?.length === 0 && <p>No revisions yet.</p>}
      {data?.map((r) => (
        <div className="between log" key={r.id}>
          <span>
            #{r.id} · {timestamp(r.created_at)} IST
          </span>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                restore((await request<{ content: Portfolio }>("revision?id=" + r.id)).content)
              } catch (e) {
                setWarning(reason(e))
              }
            }}
          >
            Load
          </Button>
        </div>
      ))}
    </>
  )
}
export default function Editor({ version }: { version: { content: Portfolio; id: number } }) {
  const [draft, update] = useState(version.content),
    [saved, setSaved] = useState(version)
  const [tab, switchTab] = useState<Tab>("profile"),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [saving, setSaving] = useState(false),
    [history, setHistory] = useState(false)
  const [uploads, countUploads] = useState(0)
  useEffect(() => {
    const begin = () => countUploads((n) => n + 1),
      finish = () => countUploads((n) => Math.max(n - 1, 0))
    window.addEventListener("portfolio:upload-start", begin)
    window.addEventListener("portfolio:upload-done", finish)
    return () => {
      window.removeEventListener("portfolio:upload-start", begin)
      window.removeEventListener("portfolio:upload-done", finish)
    }
  }, [])
  const dirty = uploads > 0 || JSON.stringify(saved.content) !== JSON.stringify(draft)
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])
  function profile(k: keyof Portfolio["profile"], v: string) {
    update((d) => ({ ...d, profile: { ...d.profile, [k]: v } }))
  }
  function settings(patch: Partial<Portfolio["settings"]>) {
    update((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
  }
  async function save() {
    setError("")
    setStatus("")
    const parsed = contentSchema.safeParse(draft)
    if (!parsed.success) {
      const issue = parsed.error.issues[0],
        area = issue.path[0] as Tab
      if (tabs.includes(area)) switchTab(area)
      setError(
        issue.path.map((p) => (typeof p === "number" ? "Entry " + (p + 1) : String(p))).join(" / ") +
          " — " +
          issue.message,
      )
      return
    }
    setSaving(true)
    try {
      const { id } = await request<{ id: number }>("publish", { id: saved.id, content: parsed.data })
      setSaved({ id, content: parsed.data })
      update(parsed.data)
      setStatus("Published revision " + id + ".")
    } catch (e) {
      setError(reason(e))
    } finally {
      setSaving(false)
    }
  }
  const visible = draft.settings.visible
  const group = collections.includes(tab as Collection) ? (tab as Collection) : null
  function patchItem(key: Collection, index: number, patch: Record<string, string | boolean>) {
    update((d) => ({ ...d, [key]: d[key].map((v, i) => (i === index ? { ...v, ...patch } : v)) }))
  }
  function add(key: Collection) {
    const base =
      key === "skills"
        ? { title: "", items: "" }
        : key === "projects"
          ? {
              title: "",
              slug: "",
              summary: "",
              details: "",
              image: "",
              stack: "",
              github: "",
              live: "",
              featured: true,
            }
          : { title: "", place: "", period: "", description: "", url: "" }
    update((d) => ({ ...d, [key]: [base, ...d[key]] }))
  }
  return (
    <div className="stacked editor">
      <div className="savebar">
        <div className="between">
          <div className="row">
            <span className="quiet">
              {dirty ? "Unpublished changes" : saved.id ? "Revision " + saved.id : "Resume defaults"}
            </span>
            <Dialog.Root open={history} onOpenChange={setHistory}>
              <Dialog.Trigger
                disabled={uploads > 0 || saving}
                className="square"
                aria-label="Revision history"
                title="Revision history"
              >
                <History size={19} />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="overlay" />
                <Dialog.Content className="history">
                  <div className="between">
                    <Dialog.Title>Revision history</Dialog.Title>
                    <Dialog.Close className="square" aria-label="Close">
                      <X size={20} />
                    </Dialog.Close>
                  </div>
                  <Dialog.Description>Up to 20 published revisions.</Dialog.Description>
                  <HistoryPicker
                    restore={(v) => {
                      update(v)
                      setHistory(false)
                      setStatus("Revision loaded in editor.")
                      setError("")
                    }}
                  />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
          <div className="row">
            <Button
              variant="ghost"
              disabled={!dirty || saving || uploads > 0}
              onClick={() => {
                if (confirm("Discard your unsaved edits?")) {
                  update(saved.content)
                  setStatus("")
                  setError("")
                }
              }}
            >
              Discard
            </Button>
            <Button disabled={saving || uploads > 0 || (!dirty && saved.id !== 0)} onClick={save}>
              <Check size={17} />
              {saving ? "Publishing…" : "Publish changes"}
            </Button>
          </div>
        </div>
        {error && <span role="alert">{error}</span>}
        {status && !dirty && <span role="status">{status}</span>}
      </div>
      <div className="editor-tabs">
        {tabs.map((key) => (
          <button
            disabled={uploads > 0 || saving}
            key={key}
            aria-pressed={tab === key}
            onClick={() => switchTab(key)}
          >
            {names[key]}
          </button>
        ))}
      </div>
      <fieldset className="stacked" key={tab} disabled={saving || uploads > 0}>
        {tab === "profile" && (
          <section className="admin-box form-grid">
            {(Object.keys(profileLabels) as (keyof typeof profileLabels)[]).map((key) => {
              const rows = key === "bio" ? 7 : ["intro", "contactIntro"].includes(key) ? 3 : 0
              return (
                <div key={key} className={rows ? "wide" : ""}>
                  <Field
                    title={profileLabels[key]}
                    value={draft.profile[key]}
                    rows={rows}
                    set={(v) => profile(key, v)}
                  />
                </div>
              )
            })}
          </section>
        )}
        {tab === "media" && (
          <section className="admin-box stacked">
            <p>
              Choose a square profile photo or a wide background, then select{" "}
              <strong>Publish changes</strong>. Use JPG, PNG or WebP up to 4 MB each. You can leave
              both images empty. Add covers under Projects.
            </p>
            <Asset
              name="Profile photo (clock and About)"
              url={draft.profile.photo}
              set={(v) => profile("photo", v)}
            />
            <Asset
              name="Homepage background (landscape)"
              url={draft.profile.hero}
              set={(v) => profile("hero", v)}
            />
            <Asset
              name="Resume"
              url={draft.resume}
              set={(resume) => update((d) => ({ ...d, resume }))}
              pdf
              reset="/api/original-resume"
            />
          </section>
        )}
        {group && (
          <>
            <div className="between">
              <h2>{names[group]}</h2>
              <Button variant="outline" onClick={() => add(group)}>
                <Plus size={17} />
                Add entry
              </Button>
            </div>
            {!draft[group].length && <p>There are no entries yet. Empty sections are hidden.</p>}
            {draft[group].map((item, i) => {
              const edit = (key: string, value: string | boolean) =>
                patchItem(group, i, { [key]: value })
              return (
                <section key={i} className="admin-box stacked">
                  <div className="between">
                    <h3>{item.title || "New entry"}</h3>
                    <div className="row">
                      <Order
                        count={draft[group].length}
                        i={i}
                        swap={(j) =>
                          update((d) => ({ ...d, [group]: move<unknown>(d[group], i, j) }))
                        }
                      />
                      <button
                        className="square danger"
                        aria-label="Remove entry"
                        onClick={() => {
                          if (confirm("Remove this entry from the draft?"))
                            update((d) => ({ ...d, [group]: d[group].filter((_, n) => n !== i) }))
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                  <Field title="Title" value={item.title} set={(v) => edit("title", v)} />
                  {"items" in item ? (
                    <Field
                      title="Skills, separated by commas"
                      value={item.items}
                      set={(v) => edit("items", v)}
                    />
                  ) : "slug" in item ? (
                    <>
                      <div className="pair">
                        <Field title="URL slug" value={item.slug} set={(v) => edit("slug", v)} />
                        <Field
                          title="Technologies, separated by commas"
                          value={item.stack}
                          set={(v) => edit("stack", v)}
                        />
                      </div>
                      <Field
                        title="Summary"
                        value={item.summary}
                        rows={3}
                        set={(v) => edit("summary", v)}
                      />
                      <Field
                        title="Project details"
                        value={item.details}
                        rows={7}
                        set={(v) => edit("details", v)}
                      />
                      <div className="pair">
                        <Field
                          title="GitHub URL (optional)"
                          value={item.github}
                          set={(v) => edit("github", v)}
                        />
                        <Field
                          title="Live URL (optional)"
                          value={item.live}
                          set={(v) => edit("live", v)}
                        />
                      </div>
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={item.featured}
                          onChange={(e) => edit("featured", e.target.checked)}
                        />
                        Feature on homepage
                      </label>
                      <Asset
                        name="Project cover · up to 4 MB"
                        url={item.image}
                        set={(v) => edit("image", v)}
                      />
                    </>
                  ) : (
                    <>
                      <div className="pair">
                        <Field
                          title="Organization or place"
                          value={item.place}
                          set={(v) => edit("place", v)}
                        />
                        <Field
                          title="Dates (optional)"
                          value={item.period}
                          set={(v) => edit("period", v)}
                        />
                      </div>
                      <Field
                        title="Description (optional)"
                        rows={3}
                        value={item.description}
                        set={(v) => edit("description", v)}
                      />
                      <Field
                        title="HTTPS link (optional)"
                        value={item.url}
                        set={(v) => edit("url", v)}
                      />
                    </>
                  )}
                </section>
              )
            })}
          </>
        )}
        {tab === "settings" && (
          <>
            <section className="admin-box stacked">
              <h2>Appearance & search</h2>
              <div className="pair">
                <label className="field">
                  Accent
                  <select
                    value={draft.settings.accent}
                    onChange={(e) =>
                      settings({ accent: e.target.value as Portfolio["settings"]["accent"] })
                    }
                  >
                    {["teal", "blue", "green", "orange"].map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Default theme
                  <select
                    value={draft.settings.theme}
                    onChange={(e) =>
                      settings({ theme: e.target.value as Portfolio["settings"]["theme"] })
                    }
                  >
                    {["light", "dark", "system"].map((v) => (
                      <option key={v} value={v}>
                        {label(v)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Field
                title="Projects heading"
                value={draft.settings.workTitle}
                set={(workTitle) => settings({ workTitle })}
              />
              <Field
                title="SEO title"
                value={draft.settings.title}
                set={(title) => settings({ title })}
              />
              <Field
                title="SEO description"
                rows={3}
                value={draft.settings.description}
                set={(description) => settings({ description })}
              />
            </section>
            <section className="admin-box">
              <h2>Section order</h2>
              <p className="quiet">
                Uncheck a section to hide it. The contact section also controls access to the form
                page.
              </p>
              {[...visible, ...sections.filter((id) => !visible.includes(id))].map(
                (id: Section, i) => (
                  <div key={id} className="between log">
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={visible.includes(id)}
                        onChange={(e) =>
                          settings({
                            visible: e.target.checked
                              ? [...visible, id]
                              : visible.filter((s) => s !== id),
                          })
                        }
                      />
                      {label(id)}
                    </label>
                    {visible.includes(id) && (
                      <Order
                        i={i}
                        count={visible.length}
                        swap={(to) => settings({ visible: move(visible, i, to) })}
                      />
                    )}
                  </div>
                ),
              )}
            </section>
          </>
        )}
      </fieldset>
    </div>
  )
}
