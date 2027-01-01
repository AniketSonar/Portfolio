"use client"
import { useState } from "react"
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import { RefreshCw } from "lucide-react"
import { timestamp, type Stats } from "@/lib/model"
import { useData } from "./api"
export default function Analytics({
  full,
  tracking,
  mail,
}: {
  full: boolean
  tracking: boolean
  mail: boolean
}) {
  const [days, setDays] = useState("7")
  const { data, error, refresh } = useData<Stats>("stats?days=" + days, 60000)
  return (
    <div className="stacked">
      {!tracking && <div className="setup">Traffic recording is disabled by ANALYTICS_ENABLED.</div>}
      {!mail && !full && (
        <div className="setup">
          Email forwarding is off. Messages are still saved in your inbox. Add Gmail SMTP settings to
          enable notifications.
        </div>
      )}
      <div className="between">
        <span className="quiet">India Standard Time · Updates every minute</span>
        <div className="row">
          <select aria-label="Date range" value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="1">Today</option>
            {[7, 30, 90].map((d) => (
              <option value={d} key={d}>
                Last {d} days
              </option>
            ))}
          </select>
          <button className="square" aria-label="Refresh analytics" onClick={refresh}>
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Loading traffic…</p>}
      {data && (
        <>
          <div className="metrics">
            {[
              ["Visitors", data.visitors],
              ["Page views", data.views],
              ["Project opens", data.projects],
              ["PDF clicks", data.downloads],
              ["Form submits", data.contacts],
            ].map(([name, value]) => (
              <div key={name}>
                <span>{name}</span>
                <strong>{value.toLocaleString("en-IN")}</strong>
              </div>
            ))}
          </div>
          <section className="admin-box">
            <div className="between">
              <h2>Traffic</h2>
              <div className="key">
                <span>Page views</span>
                <span>Visitors</span>
              </div>
            </div>
            {data.views ? (
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.series} margin={{ left: -22, top: 12, right: 16 }}>
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis
                      dataKey="day"
                      tickFormatter={(v: string) => v.slice(5).split("-").reverse().join("/")}
                      tickLine={false}
                      minTickGap={28}
                    />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        borderColor: "var(--line)",
                        borderRadius: 10,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="views"
                      name="Page views"
                      stroke="#057e94"
                      fill="#11bccc"
                      fillOpacity={0.13}
                      strokeWidth={2.5}
                      dot={days === "1"}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="visitors"
                      name="Visitors"
                      stroke="#5181e0"
                      fill="#5181e0"
                      fillOpacity={0.1}
                      strokeWidth={2.5}
                      dot={days === "1"}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty">No visits recorded for this period.</div>
            )}
            <p className="quiet">
              Visitor numbers are estimates. Network changes, shared devices and privacy settings can
              affect the totals.
            </p>
          </section>
          {full ? (
            <div className="ranks">
              {Object.entries(data.breakdowns).map(([name, values]) => (
                <section className="admin-box" key={name}>
                  <h2>{name}</h2>
                  {values.map((v) => (
                    <div className="rank" key={v.label}>
                      <div className="between">
                        <span>{v.label}</span>
                        <b>{v.count}</b>
                      </div>
                      <div style={{ width: (v.count / values[0].count) * 100 + "%" }} />
                    </div>
                  ))}
                </section>
              ))}
            </div>
          ) : (
            <div className="row">
              <a className="inline-link" href="/admin/analytics">
                Full analytics
              </a>
              <a className="inline-link" href="/admin/messages">
                Open inbox
              </a>
              <a className="inline-link" href="/admin/content">
                Edit portfolio
              </a>
            </div>
          )}
          <section className="admin-box">
            <h2>Recent activity</h2>
            {data.recent.length ? (
              <div className="scroll-x">
                <table>
                  <thead>
                    <tr>
                      {["Time (IST)", "Event", "Page or target", "Device", "Approx. location"].map(
                        (x) => (
                          <th key={x}>{x}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent.slice(0, full ? 50 : 6).map((e, i) => (
                      <tr key={i}>
                        <td>{timestamp(e.created_at)}</td>
                        <td>{e.event}</td>
                        <td>{e.target || e.path}</td>
                        <td>{e.device}</td>
                        <td>
                          {[e.city, e.country].filter((x) => x !== "Unknown").join(", ") ||
                            "Unavailable"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>No activity in this period.</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
