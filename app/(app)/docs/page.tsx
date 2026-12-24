import Link from "next/link";
import {
  BookOpen,
  Zap,
  Globe,
  Database,
  ShieldCheck,
  ArrowRight,
  Terminal,
} from "lucide-react";

const sections = [
  {
    icon: Zap,
    title: "Direct 100 MB Signed Uploads",
    body: "Every upload requests a short-lived HMAC-SHA1 signature from /api/cloudinary-sign, then streams directly from your browser to Cloudinary Edge. This bypasses Vercel's 4.5 MB serverless function payload cap while reporting live byte-level progress.",
  },
  {
    icon: Globe,
    title: "Global Drive & Public Links",
    body: "Files uploaded as Global Public appear in the shared Global Drive and receive an instant /f/[id] share page supporting inline MP4 playback, high-res image viewing, audio streaming, and PDF previews.",
  },
  {
    icon: Database,
    title: "Self-Initializing PostgreSQL Index",
    body: "Folder hierarchies, starred items, soft-trash states, and compression telemetry are persisted in Neon PostgreSQL via Prisma. Nebula Vault auto-bootstraps its Drive tables on first connection or via Connect Drive -> Sync.",
  },
  {
    icon: ShieldCheck,
    title: "Nebula Parent-Company Suite",
    body: "Nebula Vault shares its visual system, FinOps storage costing discipline, and unified geometric brand mark with Nebula Cloud (Command Centre) for a consistent multi-cloud workspace.",
  },
];

const endpoints = [
  { method: "GET", path: "/api/drive", desc: "List files, nested folders, breadcrumbs, and live storage telemetry." },
  { method: "POST", path: "/api/drive/sync", desc: "Initialize and verify PostgreSQL Drive tables from the browser." },
  { method: "POST", path: "/api/drive/import-url", desc: "Ingest a public Google Drive share link or direct URL into Vault." },
  { method: "POST", path: "/api/cloudinary-sign", desc: "Generate authenticated HMAC-SHA1 direct upload signature." },
  { method: "PATCH", path: "/api/drive/[id]", desc: "Rename, star, move folder, toggle Global/Private, or soft-trash." },
  { method: "GET", path: "/api/health", desc: "Check live Neon DB, Cloudinary, and Clerk readiness." },
];

export default function DocsPage() {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500">
            Knowledge Base
          </p>
          <h2 className="text-xl font-semibold tracking-tight mt-0.5 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-500" />
            Nebula Vault Documentation
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Architecture, API reference, and external drive connection guides.
          </p>
        </div>

        <Link
          href="/connect"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium self-start sm:self-auto"
        >
          Open Connect Drive
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Core Concepts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.title}
              className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-2.5"
            >
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold">{s.title}</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {s.body}
              </p>
            </div>
          );
        })}
      </div>

      {/* API Reference Table */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-semibold">REST API Reference</h3>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {endpoints.map((ep) => (
            <div
              key={`${ep.method}-${ep.path}`}
              className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-3 font-mono">
                <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold text-[10px]">
                  {ep.method}
                </span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {ep.path}
                </span>
              </div>
              <span className="text-zinc-500">{ep.desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
