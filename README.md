# Nebula Vault — Cloud Media Compression & Social Studio

[Next.js](https://www.google.com/search?q=https%3A%2F%2Fnextjs.org%2F) [TypeScript](https://www.google.com/search?q=https%3A%2F%2Fwww.typescriptlang.org%2F) [Tailwind CSS](https://www.google.com/search?q=https%3A%2F%2Ftailwindcss.com%2F) [Prisma](https://www.google.com/search?q=https%3A%2F%2Fwww.prisma.io%2F) [Cloudinary](https://www.google.com/search?q=https%3A%2F%2Fcloudinary.com%2F) [Vercel](https://www.google.com/search?q=https%3A%2F%2Fvercel.com%2F)

**Nebula Vault** is a production-ready media storage, video compression, and social image studio built with **Next.js 15 App Router**, **Cloudinary**, **Neon PostgreSQL (Prisma)**, and **Clerk**. Designed for serverless deployment on **Vercel**, it streams large media directly from the browser to Cloudinary using signed uploads—eliminating serverless payload bottlenecks while tracking real-time compression savings.

---

## Architecture & Upload Pipeline

```mermaid
flowchart LR
    U[Browser Client] -->|1. POST /api/cloudinary-sign| S[Vercel API Route\nClerk Auth + HMAC-SHA1]
    S -->|2. Signed Token| U
    U -->|3. Direct Stream up to 100 MB| C[Cloudinary Edge\nAuto Quality + MP4 / Smart Crop]
    C -->|4. public_id, url, bytes, duration| U
    U -->|5. POST /api/videos| API[Vercel API Route\nPrisma Singleton]
    API -->|6. Persist Metadata| DB[(Neon PostgreSQL)]
    C -->|CDN Delivery| W[Public Watch Page\n/video/id & Dashboard]
```

> **Why Direct Signed Uploads?** Vercel Serverless Functions enforce a 4.5 MB request body limit. By signing upload parameters server-side and streaming bytes directly from the browser to Cloudinary, Nebula Vault supports uploads up to **100 MB** with live `0% → 100%` progress tracking.

---

## Key Features

| Module | Capabilities |
| :--- | :--- |
| **Media Library (`/home`)** | Real-time storage & bandwidth-saved KPI strip, instant search, All/My Uploads filter, sort (newest, oldest, savings, duration), Grid/List views, in-app theater player modal, and owner-verified deletion from both Cloudinary and PostgreSQL. |
| **Video Upload (`/video-upload`)** | Drag-and-drop dropzone, instant local HTML5 preview, signed direct-to-Cloudinary upload (up to 100 MB), real-time progress bar, and multi-stage status telemetry. |
| **Social Share Studio (`/social-share`)** | Upload once and generate AI subject-aware (`gravity="auto"`) crops across 8 presets (Instagram Square/Portrait/Story, X Post/Header, LinkedIn Banner, YouTube Thumbnail, Facebook Cover) with PNG, WebP, or JPG export and one-click CDN URL copy. |
| **Public Watch Pages (`/video/[id]`)** | Shareable standalone player pages backed by Prisma, displaying original vs. compressed size badges and direct MP4 download links. |
| **Keyboard-First UI** | High-contrast **Obsidian Carbon** dark mode and crisp Light Ink mode with persistent theme toggle, collapsible sidebar rail, `⌘K` / `Ctrl+K` command palette, and `prefers-reduced-motion` support. |

---

## Tech Stack

* **Framework:** Next.js 15 (App Router, Turbopack) & React 19
* **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`) & Lucide Icons
* **Authentication:** Clerk (`@clerk/nextjs` v6)
* **Database & ORM:** PostgreSQL (Neon) + Prisma 6 (serverless singleton)
* **Media Storage & CDN:** Cloudinary SDK + `next-cloudinary`
* **Hosting:** Vercel (`vercel.json` + `/api/health` readiness endpoint)

---

## Project Structure

```text
nebula-vault/
├── app/
│   ├── (app)/
│   │   ├── layout.tsx              # Collapsible sidebar, top bar, ⌘K palette, theme toggle
│   │   ├── home/page.tsx           # Media Library dashboard + KPI strip + modal player
│   │   ├── video-upload/page.tsx   # Direct signed Cloudinary video uploader
│   │   └── social-share/page.tsx   # 8-preset AI-cropped Social Share Studio
│   ├── (auth)/
│   │   ├── sign-in/[[...sign-in]]/ # Clerk sign-in view
│   │   └── sign-up/[[...sign-up]]/ # Clerk sign-up view
│   ├── video/[id]/page.tsx         # Public shareable video watch page
│   ├── api/
│   │   ├── cloudinary-sign/        # POST: HMAC-SHA1 upload signature generator
│   │   ├── videos/                 # GET: list/search/filter · POST: save metadata
│   │   ├── videos/[id]/            # GET: single video · DELETE: owner-scoped cleanup
│   │   ├── video-upload/           # POST: small-file server upload fallback
│   │   ├── image-upload/           # POST: small-file image upload fallback
│   │   └── health/                 # GET: DB, Cloudinary, and Clerk healthcheck
│   ├── globals.css                 # Tailwind v4 tokens (Obsidian Carbon + Light Ink)
│   ├── layout.tsx                  # Root layout (ClerkProvider + ThemeProvider + Fonts)
│   └── page.tsx                    # Nebula Vault SaaS landing page
├── components/
│   ├── CommandPalette.tsx          # ⌘K / Ctrl+K quick jump & actions modal
│   ├── ThemeProvider.tsx           # Persistent dark/light theme context
│   ├── VideoCard.tsx               # Grid & list video cards with compression bars
│   └── VideoPlayerModal.tsx        # In-app theater video player modal
├── lib/
│   ├── cloudinary.ts               # Centralized Cloudinary SDK & signing helpers
│   ├── format.ts                   # Byte/duration formatters & CDN URL builders
│   └── prisma.ts                   # Serverless-safe PrismaClient singleton
├── prisma/
│   ├── schema.prisma               # Indexed Video model
│   └── migrations/                 # Prisma SQL migrations
├── types/index.ts                  # Shared TypeScript interfaces
├── middleware.ts                   # Clerk route & API protection
├── next.config.ts                  # Remote image patterns (Cloudinary & Clerk)
├── vercel.json                     # Vercel build & 60s function timeout config
└── .env.example                    # Environment variable template
```

---

## API Reference

| Endpoint | Method | Auth | Description |
| :--- | :--- | :--- | :--- |
| `/api/cloudinary-sign` | `POST` | Required | Generates an HMAC-SHA1 upload signature for direct browser uploads (`video` or `image`). |
| `/api/videos` | `GET` | Public (`?mine=true` requires auth) | Lists videos ordered by `createdAt desc`; supports `?q=` search and `?mine=true`. |
| `/api/videos` | `POST` | Required | Saves metadata for a directly uploaded Cloudinary video into PostgreSQL. |
| `/api/videos/[id]` | `GET` | Public | Fetches metadata for a single video by ID. |
| `/api/videos/[id]` | `DELETE` | Owner only | Deletes the video asset from Cloudinary and removes its record from PostgreSQL. |
| `/api/health` | `GET` | Public | Verifies database connectivity plus Cloudinary and Clerk environment configuration. |

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development and configure the same keys in Vercel:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | Pooled PostgreSQL connection string (e.g., Neon `?sslmode=require`). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key from [Clerk Dashboard](https://www.google.com/search?q=https%3A%2F%2Fdashboard.clerk.com). |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Set to `/sign-in`. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Yes | Set to `/sign-up`. |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Yes | Set to `/home`. |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Yes | Set to `/home`. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name from [Cloudinary Console](https://www.google.com/search?q=https%3A%2F%2Fconsole.cloudinary.com). |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret (server-side only). |

---

## Deploying to Vercel

1. **Provision Managed Services**
   * Create a PostgreSQL database on [Neon](https://www.google.com/search?q=https%3A%2F%2Fneon.tech) and copy the **pooled** connection string.
   * Create an application in [Clerk](https://www.google.com/search?q=https%3A%2F%2Fdashboard.clerk.com) and grab your API keys.
   * Copy your Cloud Name, API Key, and API Secret from [Cloudinary](https://www.google.com/search?q=https%3A%2F%2Fconsole.cloudinary.com).
2. **Push to GitHub**

   ```bash
   git init
   git add .
   git commit -m "Initial commit: Nebula Vault Vercel-ready build"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. **Import in Vercel**
   * Open [vercel.com/new](https://www.google.com/search?q=https%3A%2F%2Fvercel.com%2Fnew) and import your repository.
   * Add all environment variables from the table above under **Project Settings → Environment Variables**.
   * Click **Deploy** (`postinstall` and `build` automatically run `prisma generate && next build`).
4. **Push Database Schema & Verify**

   ```bash
   # Run once locally with your production DATABASE_URL in .env.local
   npx prisma db push
   ```

   Visit `https://<your-deployment>.vercel.app/api/health` — you should see `{"status":"ok","checks":{"database":true,"cloudinary":true,"clerk":true}}`.

---

## Local Development

```bash
# 1. Install dependencies (automatically runs prisma generate)
npm install

# 2. Configure environment variables
cp .env.example .env.local

# 3. Sync Prisma schema with PostgreSQL
npm run db:push

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](https://www.google.com/search?q=http%3A%2F%2Flocalhost%3A3000). Press `⌘K` (macOS) or `Ctrl+K` (Windows/Linux) inside the app to open the command palette.

---

## Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start Next.js dev server with Turbopack |
| `npm run build` | Generate Prisma Client and build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |
| `npm run db:push` | Push Prisma schema changes to PostgreSQL |
| `npm run db:migrate` | Apply production Prisma migrations (`migrate deploy`) |
| `npm run db:studio` | Open Prisma Studio database browser |