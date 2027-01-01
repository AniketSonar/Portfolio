"use client"
import { useState, useEffect } from "react"
export async function request<T = unknown>(path: string, payload?: unknown): Promise<T> {
  const upload = payload instanceof FormData
  const result = await fetch("/api/admin/" + path, {
    method: payload === undefined ? "GET" : "POST",
    headers: upload ? {} : { "Content-Type": "application/json" },
    body: upload ? payload : JSON.stringify(payload),
    cache: "no-store",
  })
  const data = await result.json().catch(() => null)
  if (!result.ok) throw new Error(data?.error || "Request failed. Please retry.")
  return data
}
export const reason = (e: unknown) => (e instanceof Error ? e.message : "Please retry.")
export function useData<T>(path: string, interval = 0) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [reload, setReload] = useState(0)
  useEffect(() => {
    let active = true
    const run = () => {
      request<T>(path)
        .then((r) => {
          if (active) {
            setData(r)
            setError("")
          }
        })
        .catch((e) => {
          if (active) setError(reason(e))
        })
    }
    setData(null)
    setError("")
    run()
    const timer = interval
      ? window.setInterval(() => {
          if (!document.hidden) run()
        }, interval)
      : 0
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [path, interval, reload])
  return { data, error, refresh: () => setReload((r) => r + 1) }
}
