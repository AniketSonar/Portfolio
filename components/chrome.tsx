"use client"
import Link, { useLinkStatus } from "next/link"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Menu, X, Sun, Moon } from "lucide-react"
import type { Section, EventType } from "@/lib/model"

export function Theme() {
  function change() {
    const root = document.documentElement
    const next = root.dataset.theme === "dark" ? "light" : "dark"
    root.dataset.theme = next
    try {
      localStorage.setItem("as-theme", next)
    } catch {}
  }
  return (
    <button
      className="square theme"
      type="button"
      aria-label="Toggle light or dark theme"
      onClick={change}
    >
      <Sun size={21} />
      <Moon size={21} />
    </button>
  )
}
function getDocumentTop(el: HTMLElement) {
  let top = 0
  let cur: HTMLElement | null = el
  while (cur) {
    top += cur.offsetTop
    cur = cur.offsetParent as HTMLElement | null
  }
  return top
}

function scrollToSection(id: string, smooth = true) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const behavior: ScrollBehavior = smooth && !reduced ? "smooth" : "auto"
  if (!id || id === "home") {
    window.scrollTo({ top: 0, behavior })
    return true
  }
  const target = document.getElementById(id)
  if (!target) return false
  if (target.dataset.reveal === "hidden") target.dataset.reveal = "visible"
  const navHeight = document.querySelector("header.mast")?.getBoundingClientRect().height || 0
  const top = Math.max(0, getDocumentTop(target) - navHeight)
  window.scrollTo({ top, behavior })
  return true
}

export function Header({
  initials,
  name,
  visible,
}: {
  initials: string
  name: string
  visible: Section[]
}) {
  const path = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(path === "/" ? "home" : path.split("/")[1])
  const links = [
    "home",
    ...(["projects", "about", "experience", "contact"] as const).filter((id) =>
      visible.includes(id),
    ),
  ]
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    const update = () => {
      setScrolled(window.scrollY > 36)
      if (path !== "/") {
        setActive(path.split("/")[1])
        return
      }
      const navHeight = document.querySelector("header.mast")?.getBoundingClientRect().height || 0
      const probe = navHeight + Math.min(window.innerHeight * 0.25, 180)
      const ids = Array.from(document.querySelectorAll("main section[id]"))
        .map((el) => el.id)
        .filter((id) => ["projects", "about", "experience", "contact"].includes(id))
      const current = ids.filter((id) => {
        const el = document.getElementById(id)
        return el && el.getBoundingClientRect().top <= probe
      })
      setActive(current.at(-1) || "home")
    }
    const onHash = () => {
      if (path !== "/") return
      const id = window.location.hash.replace(/^#/, "")
      if (id) scrollToSection(id, true)
      else scrollToSection("home", true)
      setActive(id || "home")
    }
    update()
    let hashTimer: number | undefined
    if (path === "/" && window.location.hash) {
      const initialId = window.location.hash.replace(/^#/, "")
      hashTimer = window.setTimeout(() => {
        scrollToSection(initialId, false)
        setActive(initialId || "home")
      }, 60)
    }
    window.addEventListener("keydown", close)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("hashchange", onHash)
    window.addEventListener("popstate", onHash)
    return () => {
      if (hashTimer !== undefined) window.clearTimeout(hashTimer)
      window.removeEventListener("keydown", close)
      window.removeEventListener("scroll", update)
      window.removeEventListener("hashchange", onHash)
      window.removeEventListener("popstate", onHash)
    }
  }, [path])

  function navigateTo(id: string) {
    return (e: React.MouseEvent<HTMLAnchorElement>) => {
      setOpen(false)
      if (path !== "/") return
      if (!scrollToSection(id, true)) return
      e.preventDefault()
      setActive(id)
      const nextHash = id === "home" ? "" : "#" + id
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, "", nextHash || window.location.pathname)
      }
    }
  }

  return (
    <header
      className={["mast", path === "/" && "home-mast", path === "/" && !scrolled && "over-hero"]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="wrap topbar">
        <Link
          href={path === "/" ? "#home" : "/#home"}
          className="brand"
          aria-label={name + " home"}
          onClick={navigateTo("home")}
        >
          <span className="brand-name">{name}</span>
        </Link>
        <nav id="main-nav" className={open ? "opened" : ""} aria-label="Main">
          {links.map((id) => (
            <Link
              aria-current={active === id ? "location" : undefined}
              key={id}
              href={path === "/" ? "#" + id : "/#" + id}
              onClick={navigateTo(id)}
            >
              {id}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <Theme />
          <button
            className="square menu"
            aria-controls="main-nav"
            aria-expanded={open}
            aria-label="Navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}

export function optedOut() {
  try {
    return (
      localStorage.getItem("as-privacy") === "off" ||
      navigator.doNotTrack === "1" ||
      !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
    )
  } catch {
    return true
  }
}
export function Metrics() {
  const path = usePathname()
  useEffect(() => {
    const log = (event: EventType, target = "") => {
      if (optedOut()) return
      const referrer = document.referrer ? new URL(document.referrer).hostname : ""
      void fetch("/api/events", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          event,
          target,
          referrer: referrer === location.hostname ? "" : referrer,
        }),
      }).catch(() => {})
    }
    const timer = window.setTimeout(() => {
      log("view")
      if (path.startsWith("/projects/")) log("project", path.split("/")[2])
    }, 100)
    function clicked(e: MouseEvent) {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-event]") : null
      if (el) log(el.dataset.event as EventType, el.dataset.target)
    }
    document.addEventListener("click", clicked)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("click", clicked)
    }
  }, [path])
  return null
}

export function LinkPendingDot() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return <span className="link-pending" aria-label="Loading" role="status" />
}

export function RevealObserver() {
  const path = usePathname()
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const items = Array.from(
      document.querySelectorAll<HTMLElement>(
        "main .band, main .work, main .skill-list > div, main .records > article",
      ),
    )
    if (!items.length) return
    const vh = window.innerHeight
    const pending: HTMLElement[] = []
    for (const el of items) {
      if (el.dataset.reveal === "visible") continue
      if (el.getBoundingClientRect().top > vh * 0.94) {
        el.dataset.reveal = "hidden"
        pending.push(el)
      }
    }
    if (!pending.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          el.dataset.reveal = "visible"
          io.unobserve(el)
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" },
    )
    for (const el of pending) io.observe(el)
    return () => io.disconnect()
  }, [path])
  return null
}
