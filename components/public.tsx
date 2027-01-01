import Image from "next/image"
import Link from "next/link"
import { FiGithub, FiLinkedin } from "react-icons/fi"
import { Mail, ExternalLink, Layers, FileText, ArrowUpRight } from "lucide-react"
import { chunks, type Portfolio, type Entry, type Project } from "@/lib/model"
import { tracking } from "@/lib/server/db"
import { Header, Metrics, RevealObserver, LinkPendingDot } from "./chrome"
import { Button } from "./ui/button"
import { ContactForm } from "./contact"

export function Social({ p, labels = false }: { p: Portfolio["profile"]; labels?: boolean }) {
  return (
    <div className={labels ? "social social-pills" : "social social-icons"}>
      {p.github && (
        <a
          href={p.github}
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub"
          title="GitHub"
          data-event="github"
        >
          <FiGithub size={17} strokeWidth={2} aria-hidden="true" />
          {labels && <span>GitHub</span>}
        </a>
      )}
      {p.linkedin && (
        <a
          href={p.linkedin}
          target="_blank"
          rel="noreferrer"
          aria-label="LinkedIn"
          title="LinkedIn"
          data-event="linkedin"
        >
          <FiLinkedin size={17} strokeWidth={2} aria-hidden="true" />
          {labels && <span>LinkedIn</span>}
        </a>
      )}
      <a
        href={"mailto:" + p.email}
        aria-label="Email"
        title="Email"
        data-event="email"
      >
        <Mail size={17} strokeWidth={2} aria-hidden="true" />
        {labels && <span>Email</span>}
      </a>
    </div>
  )
}
export function Shell({ site, children }: { site: Portfolio; children: React.ReactNode }) {
  const p = site.profile
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Header
        initials={p.initials}
        name={p.name}
        visible={site.settings.visible.filter(
          (id) => id === "contact" || id === "about" || site[id].length > 0,
        )}
      />
      <main id="content">{children}</main>
      <footer>
        <div className="wrap row">
          <span>
            © {new Date().getFullYear()} {p.name}
          </span>
          <Social p={p} />
        </div>
      </footer>
      <RevealObserver />
      {tracking && <Metrics />}
    </>
  )
}

export function Hero({ site }: { site: Portfolio }) {
  const p = site.profile
  const work = site.settings.visible.includes("projects") && site.projects.length > 0
  return (
    <section id="home" className="hero">
      {p.hero && (
        <Image className="hero-art" src={p.hero} alt="" fill priority sizes="100vw" unoptimized />
      )}
      <div className="wrap hero-wrap">
        <div className="intro">
          <div className="greeting">{p.greeting}</div>
          <h1 className={p.name.length > 17 ? "long" : ""}>{p.name}</h1>
          <p className="role">{p.role}</p>
          <p className="lead">{p.intro}</p>
          <div className="row actions">
            {work && (
              <Button asChild>
                <Link href="#projects">
                  <Layers size={18} aria-hidden="true" />
                  View projects
                </Link>
              </Button>
            )}
            <Button asChild variant={work ? "outline" : "solid"}>
              <Link href="/resume">
                <FileText size={18} aria-hidden="true" />
                View resume
              </Link>
            </Button>
            {site.settings.visible.includes("contact") && (
              <Button asChild variant="outline">
                <Link href="#contact">
                  <Mail size={18} aria-hidden="true" />
                  Contact me
                </Link>
              </Button>
            )}
          </div>
        </div>
        <aside
          className={p.photo ? "portrait-block" : "portrait-block compact"}
          aria-label="Profile photo and social links"
        >
          {p.photo && (
            <div className="portrait-frame">
              <Image
                className="portrait"
                src={p.photo}
                width={340}
                height={340}
                alt={p.name}
                sizes="(max-width: 780px) 264px, (max-width: 1120px) 300px, 340px"
                unoptimized
                priority
              />
            </div>
          )}
          <Social p={p} labels />
        </aside>
      </div>
    </section>
  )
}
export function Tags({ tags }: { tags: string }) {
  return (
    <ul className="tags">
      {chunks(tags).map((v, i) => (
        <li key={i}>{v}</li>
      ))}
    </ul>
  )
}
export function Work({ projects }: { projects: Project[] }) {
  return (
    <div className="work-grid">
      {projects.map((p) => (
        <article className="work" key={p.slug}>
          <Link href={"/projects/" + p.slug}>
            {p.image && (
              <div className="illustration">
                <Image
                  src={p.image}
                  fill
                  alt=""
                  sizes="(max-width: 760px) 100vw, 600px"
                  unoptimized
                />
              </div>
            )}
            <h3>
              <span>{p.title}</span>
              <LinkPendingDot />
              <ArrowUpRight aria-hidden="true" size={24} />
            </h3>
          </Link>
          <p>{p.summary}</p>
          <Tags tags={p.stack} />
        </article>
      ))}
    </div>
  )
}
function Records({ items }: { items: Entry[] }) {
  return (
    <div className="records">
      {items.map((r, i) => (
        <article key={i}>
          <div className="record-heading">
            <h3>
              {r.url ? (
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.title} <ExternalLink size={17} className="inline" />
                </a>
              ) : (
                r.title
              )}
            </h3>
            {r.period && <span className="date">{r.period}</span>}
          </div>
          {r.place && <div className="place">{r.place}</div>}
          {r.description && <p className="multiline">{r.description}</p>}
        </article>
      ))}
    </div>
  )
}
export function Sections({ site: s }: { site: Portfolio }) {
  const p = s.profile
  return s.settings.visible.map((id) => {
    if (id === "contact") return <ContactForm key={id} profile={p} />
    if (id === "projects") {
      const featured = s.projects.filter((item) => item.featured)
      return s.projects.length ? (
        <section className="band work-band" id={id} key={id}>
          <div className="wrap">
            <div className="section-head">
              <h2>
                {s.settings.workTitle}
                <span>.</span>
              </h2>
            </div>
            {featured.length ? (
              <Work projects={featured} />
            ) : (
              <p>Browse the full project collection.</p>
            )}
            <div className="more">
              <Link className="inline-link" href="/projects">
                <span>All projects</span> <LinkPendingDot /> <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      ) : null
    }
    if (id === "about")
      return (
        <section className="band" id={id} key={id}>
          <div className="wrap split">
            <div>
              <h2>
                About me<span>.</span>
              </h2>
              {p.photo && (
                <Image
                  className="photo"
                  width={240}
                  height={240}
                  src={p.photo}
                  unoptimized
                  alt={p.name}
                />
              )}
            </div>
            <div>
              <p className="multiline bio">{p.bio}</p>
              <Link className="inline-link" href="/resume">
                View my resume
              </Link>
            </div>
          </div>
        </section>
      )
    if (!s[id].length) return null
    return (
      <section className="band" id={id} key={id}>
        <div className="wrap split">
          <h2>
            {id === "skills" ? "Technical skills" : id[0].toUpperCase() + id.slice(1)}
            <span>.</span>
          </h2>
          {id === "skills" ? (
            <div className="skill-list">
              {s.skills.map((r, i) => (
                <div key={i}>
                  <h3>{r.title}</h3>
                  <p>{chunks(r.items).join(" · ")}</p>
                </div>
              ))}
            </div>
          ) : (
            <Records items={s[id]} />
          )}
        </div>
      </section>
    )
  })
}
