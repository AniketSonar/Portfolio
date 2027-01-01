import Link from "next/link"
export default function NotFound() {
  return (
    <main className="wrap subpage">
      <h1>
        Page unavailable<span>.</span>
      </h1>
      <Link className="btn ink" href="/">
        Return home
      </Link>
    </main>
  )
}
