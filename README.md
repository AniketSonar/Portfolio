# Aniket Sonar · Portfolio

Personal developer portfolio and CMS built with Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL, Auth, Storage), and Gmail SMTP via Nodemailer. There is no Prisma or external ORM. The private admin dashboard lives at `/admin`.

**Production domain:** https://aniketsonar.vercel.app

## Features

- **Public portfolio:** Hero with uploaded profile photo, featured & full project listings, dynamic project detail pages (`/projects/[slug]` with ISR), skills, experience, education, certifications, achievements, resume viewer (`/resume` + legacy `/resume.pdf` dynamic `307` redirect), and contact form.
- **SEO & performance:** Server-rendered metadata, canonical URLs, Open Graph / Twitter cards, Schema.org JSON-LD (`WebSite`, `ProfilePage`, `Person`, `BreadcrumbList`), dynamic `sitemap.xml` with `lastModified`, `robots.txt` allowing published `/api/media/`, preview `noindex` protection, bounded media caching with SHA-256 ETag revalidation, and `AS` favicon (`/icon.svg`, `/favicon.ico`).
- **Private admin dashboard (`/admin`):** Revision-based CMS with 20-version history, image/resume uploads (private Supabase Storage bucket, server-side WebP conversion via `sharp`), contact inbox with HTML email forwarding & retry, privacy-respecting first-party analytics (IST), and security/session management.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack dev, ISR) · React 19 · TypeScript 5 · Tailwind CSS 4
- **Backend / Data:** Next.js API Routes · Supabase PostgreSQL, Auth & Private Storage (`@supabase/supabase-js`)
- **Email:** Gmail SMTP via Nodemailer (HTML + plain-text fallback)
- **Validation & UI:** Zod · Lucide Icons · React Icons · Radix UI · Recharts (admin only) · Sharp
- **Hosting:** Vercel

## Local Installation

Requires **Node.js 22.13+** (Node.js 24 LTS recommended).

```sh
npm ci
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Use `npm run dev:webpack` if you need the Webpack dev fallback.

## Environment Variables

Configure all values in `.env.local` locally and in **Vercel → Project Settings → Environment Variables** for production. Never commit `.env.local` or prefix private keys with `NEXT_PUBLIC_`.

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (`https://YOURPROJECT.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server secret / service role key (private) |
| `ADMIN_USER_ID` | Confirmed Supabase Auth user UUID allowed into `/admin` |
| `ANALYTICS_SECRET` | Random secret (`>= 32` chars) for session/visitor digests |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; `https://aniketsonar.vercel.app` on Vercel Production |
| `GOOGLE_SITE_VERIFICATION` | Optional override for Search Console meta verification token |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` (SSL) or `587` (STARTTLS) |
| `SMTP_USER` | Sending Gmail address |
| `SMTP_PASS` | 16-character Gmail App Password |
| `CONTACT_RECEIVER_EMAIL` | Destination inbox for contact notifications |
| `ANALYTICS_ENABLED` | `true` by default; set `false` to disable tracking |

Generate `ANALYTICS_SECRET` with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## Supabase Setup

1. Create a dedicated Supabase project with the Data API enabled.
2. Run [supabase/setup.sql](supabase/setup.sql) in the SQL Editor (creates 6 RLS-protected tables, the private `portfolio-assets` bucket, and 3 server-only functions).
3. In **Authentication**, keep email/password enabled, **disable public sign-ups**, disable anonymous sign-ins, and create one confirmed admin user. Copy its UUID to `ADMIN_USER_ID`.
4. Copy the project URL and API keys into `.env.local` and verify with `npm run doctor`.

## Vercel Deployment

1. Push the repository to GitHub (confirm `.env.local` is not tracked).
2. Import the project in Vercel (Next.js, Node.js 24, default `npm run build`).
3. Add all production environment variables in Vercel Project Settings, including `NEXT_PUBLIC_SITE_URL=https://aniketsonar.vercel.app`.
4. Keep preview deployments unindexed (automatic when `VERCEL_ENV === "preview"`).
5. Update **Supabase Authentication → URL Configuration → Site URL** to your production HTTPS domain.
6. After deploying, verify `/robots.txt`, `/sitemap.xml`, `/resume.pdf` (`307`), `/favicon.ico`, and submit one test contact message.

## Google Search Console

- Verification meta tag is preserved in `app/layout.tsx` (overridable via `GOOGLE_SITE_VERIFICATION`).
- Submit `https://aniketsonar.vercel.app/sitemap.xml` in Search Console after deployment.
- Request indexing for `/`, `/projects`, `/resume`, and `/contact` using URL Inspection.
- Verify structured data with Google's Rich Results Test (`WebSite`, `ProfilePage`, `Person`, `BreadcrumbList`).

## Scripts

```sh
npm run dev        # Start dev server (Turbopack)
npm run dev:webpack # Start dev server (Webpack fallback)
npm run doctor     # Validate env vars, Supabase, RLS, and Gmail SMTP login
npm run typecheck  # Generate route types and run TypeScript check
npm test           # Run offline content, PGlite DB/RLS, route, and email tests
npm run build      # Create production build
npm start          # Serve production build locally
npm run check      # Run typecheck, tests, and build
```

> **Note:** Check `assets/Aniket_Sonar_MCA.pdf` before pushing to a public repository if you prefer not to expose personal contact details in source control.
