"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  Database,
  Cloud,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Link2,
  Loader2,
  HardDrive,
  ArrowUpRight,
  Folder as FolderIcon,
  Lock,
} from "lucide-react";
import { Folder } from "@/types";

interface HealthState {
  status: string;
  checks: {
    database: boolean;
    cloudinary: boolean;
    clerk: boolean;
  };
}

export default function ConnectDrivePage() {
  const router = useRouter();
  const { user } = useUser();

  const [health, setHealth] = useState<HealthState | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // External Drive / URL Import form
  const [importUrl, setImportUrl] = useState("");
  const [importName, setImportName] = useState("");
  const [targetFolderId, setTargetFolderId] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const checkHealth = async () => {
    try {
      const res = await axios.get<HealthState>("/api/health");
      setHealth(res.data);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data) {
        setHealth(err.response.data as HealthState);
      }
    }
  };

  const loadFolders = async () => {
    try {
      const res = await axios.get<Folder[]>("/api/folders", {
        params: { all: "true" },
      });
      if (Array.isArray(res.data)) setFolders(res.data);
    } catch {
      // Ignore until synced
    }
  };

  useEffect(() => {
    checkHealth();
    loadFolders();
  }, []);

  const handleSyncDrive = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await axios.post<{
        synced: boolean;
        counts: { items: number; folders: number };
      }>("/api/drive/sync");
      setSyncMessage({
        type: "ok",
        text: `Drive database connected & synchronized (${res.data.counts.items} files, ${res.data.counts.folders} folders indexed).`,
      });
      await checkHealth();
      await loadFolders();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : "Sync failed. Check DATABASE_URL in Vercel Environment Variables.";
      setSyncMessage({ type: "error", text: msg });
    } finally {
      setSyncing(false);
    }
  };

  const handleImportExternal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/sign-in?redirect_url=/connect");
      return;
    }
    if (!importUrl.trim()) return;

    setImporting(true);
    setImportResult(null);
    try {
      const res = await axios.post<{ name: string }>("/api/drive/import-url", {
        url: importUrl.trim(),
        name: importName.trim() || undefined,
        folderId: targetFolderId || null,
        isPublic: false,
      });
      setImportResult({
        type: "ok",
        text: `Imported "${res.data.name}" privately into your Nebula Vault.`,
      });
      setImportUrl("");
      setImportName("");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.error
          ? String(err.response.data.error)
          : "Could not import from that link. Ensure the file is publicly accessible.";
      setImportResult({ type: "error", text: msg });
    } finally {
      setImporting(false);
    }
  };

  const connectors = [
    {
      name: "Cloudinary Media Edge",
      role: "Primary Object & Transcode Layer",
      status: health?.checks.cloudinary ? "Connected" : "Needs Env Keys",
      active: Boolean(health?.checks.cloudinary),
      icon: Cloud,
      tone: "text-sky-500 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
    {
      name: "Neon PostgreSQL Drive Index",
      role: "Folders, Metadata & Access Control",
      status: health?.checks.database ? "Connected" : "Not Connected",
      active: Boolean(health?.checks.database),
      icon: Database,
      tone: "text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      name: "Google Drive Link Sync",
      role: "Direct Share-Link Ingest Pipeline",
      status: "Ready",
      active: true,
      icon: Link2,
      tone: "text-indigo-500 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
    },
    {
      name: "AWS S3 / Cloudflare R2",
      role: "Multi-Cloud Mirror (Nebula Cloud)",
      status: "Enterprise Add-on",
      active: false,
      icon: HardDrive,
      tone: "text-zinc-500 dark:text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
            Nebula Infrastructure
          </p>
          <h2 className="text-2xl font-semibold tracking-tight mt-0.5">
            Connect &amp; Sync Drive
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Initialize your Neon Drive tables in one click, verify cloud
            credentials, and import files straight from Google Drive or any
            public URL.
          </p>
        </div>

        <button
          onClick={handleSyncDrive}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 self-start sm:self-auto shrink-0"
        >
          {syncing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          {syncing ? "Syncing Schema..." : "Sync & Initialize Drive"}
        </button>
      </div>

      {syncMessage && (
        <div
          className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-xs ${
            syncMessage.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {syncMessage.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{syncMessage.text}</span>
        </div>
      )}

      {/* Live Connection Telemetry */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-start justify-between gap-4 shadow-xs">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              PostgreSQL Drive DB
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  health?.checks.database ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <p className="text-base font-semibold">
                {health?.checks.database ? "Connected" : "Awaiting Sync"}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              Neon / Prisma Singleton
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Database
              className={`w-5 h-5 ${
                health?.checks.database ? "text-emerald-500 dark:text-emerald-400" : "text-zinc-400"
              }`}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-start justify-between gap-4 shadow-xs">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Cloudinary Media Edge
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  health?.checks.cloudinary ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <p className="text-base font-semibold">
                {health?.checks.cloudinary ? "Connected" : "Missing Keys"}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              Signed 100 MB Direct Stream
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0">
            <Cloud
              className={`w-5 h-5 ${
                health?.checks.cloudinary ? "text-emerald-500 dark:text-emerald-400" : "text-zinc-400"
              }`}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-start justify-between gap-4 shadow-xs">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Clerk Identity
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  health?.checks.clerk ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <p className="text-base font-semibold">
                {health?.checks.clerk ? "Connected" : "Missing Keys"}
              </p>
            </div>
            <p className="mt-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              Session &amp; Owner RBAC
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <ShieldCheck
              className={`w-5 h-5 ${
                health?.checks.clerk ? "text-emerald-500 dark:text-emerald-400" : "text-zinc-400"
              }`}
            />
          </div>
        </div>
      </div>

      {/* Direct Google Drive / External URL Importer */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Link2 className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
              Import from Google Drive or Remote URL
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Paste a public Google Drive share link (
              <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-[#18181B]">
                drive.google.com/file/d/...
              </code>
              ) or any direct media/PDF URL to pull it directly into Nebula
              Vault.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-zinc-100 dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 shrink-0 self-start">
            <Lock className="w-3 h-3 text-amber-500" />
            Private by default
          </span>
        </div>

        <form onSubmit={handleImportExternal} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Google Drive Share Link or File URL
              </label>
              <input
                type="url"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                required
                placeholder="https://drive.google.com/file/d/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-colors"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Custom File Name (Optional)
              </label>
              <input
                type="text"
                value={importName}
                onChange={(e) => setImportName(e.target.value)}
                placeholder="e.g., pitch-deck.pdf"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-colors"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5 flex items-center gap-1">
                <FolderIcon className="w-3 h-3" />
                Destination Folder
              </label>
              <select
                value={targetFolderId}
                onChange={(e) => setTargetFolderId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-colors"
              >
                <option value="">My Drive (Root)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {importResult && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                importResult.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
              }`}
            >
              {importResult.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{importResult.text}</span>
            </div>
          )}

          <div className="flex items-center justify-end pt-1">
            <button
              type="submit"
              disabled={importing || !importUrl.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:bg-zinc-200 dark:disabled:bg-[#18181B] disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:border disabled:border-zinc-300 dark:disabled:border-zinc-800 disabled:cursor-not-allowed"
            >
              {importing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Importing to Vault...
                </>
              ) : (
                <>
                  Import to Vault
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Multi-Cloud Storage Connectors Grid */}
      <section className="space-y-3.5">
        <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Storage Backends &amp; Connectors
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectors.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.name}
                className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-center justify-between gap-4 shadow-xs"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${c.tone}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate text-zinc-900 dark:text-zinc-100">
                      {c.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {c.role}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono shrink-0 border ${
                    c.active
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-zinc-100 dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  {c.status}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
