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
        isPublic: true,
      });
      setImportResult({
        type: "ok",
        text: `Imported "${res.data.name}" into Nebula Vault Global Drive.`,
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
    },
    {
      name: "Neon PostgreSQL Drive Index",
      role: "Folders, Metadata & Access Control",
      status: health?.checks.database ? "Connected" : "Not Connected",
      active: Boolean(health?.checks.database),
    },
    {
      name: "Google Drive Link Sync",
      role: "Direct Share-Link Ingest Pipeline",
      status: "Ready",
      active: true,
    },
    {
      name: "AWS S3 / Cloudflare R2",
      role: "Multi-Cloud Mirror (Nebula Cloud)",
      status: "Enterprise Add-on",
      active: false,
    },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-indigo-500">
            Nebula Infrastructure
          </p>
          <h2 className="text-xl font-semibold tracking-tight mt-0.5">
            Connect & Sync Drive
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Initialize your Neon Drive tables in one click, verify cloud
            credentials, and import files straight from Google Drive or any
            public URL.
          </p>
        </div>

        <button
          onClick={handleSyncDrive}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-50 self-start sm:self-auto"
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
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-zinc-500">PostgreSQL Drive DB</p>
            <p className="mt-2 text-sm font-semibold">
              {health?.checks.database ? "Connected" : "Awaiting Sync"}
            </p>
            <p className="mt-1 text-[11px] font-mono text-zinc-500">
              Neon / Prisma Singleton
            </p>
          </div>
          <Database
            className={`w-5 h-5 ${
              health?.checks.database ? "text-emerald-500" : "text-zinc-400"
            }`}
          />
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-zinc-500">Cloudinary Media Edge</p>
            <p className="mt-2 text-sm font-semibold">
              {health?.checks.cloudinary ? "Connected" : "Missing Keys"}
            </p>
            <p className="mt-1 text-[11px] font-mono text-zinc-500">
              Signed 100 MB Direct Stream
            </p>
          </div>
          <Cloud
            className={`w-5 h-5 ${
              health?.checks.cloudinary ? "text-emerald-500" : "text-zinc-400"
            }`}
          />
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-start justify-between">
          <div>
            <p className="text-xs text-zinc-500">Clerk Identity</p>
            <p className="mt-2 text-sm font-semibold">
              {health?.checks.clerk ? "Connected" : "Missing Keys"}
            </p>
            <p className="mt-1 text-[11px] font-mono text-zinc-500">
              Session & Owner RBAC
            </p>
          </div>
          <ShieldCheck
            className={`w-5 h-5 ${
              health?.checks.clerk ? "text-emerald-500" : "text-zinc-400"
            }`}
          />
        </div>
      </div>

      {/* Direct Google Drive / External URL Importer */}
      <section className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Link2 className="w-4 h-4 text-indigo-500" />
              Import from Google Drive or Remote URL
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              Paste a public Google Drive share link (
              <code className="font-mono text-[11px]">
                drive.google.com/file/d/...
              </code>
              ) or any direct media/PDF URL to pull it directly into Nebula
              Vault.
            </p>
          </div>
        </div>

        <form onSubmit={handleImportExternal} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Google Drive Share Link or File URL
              </label>
              <input
                type="url"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                required
                placeholder="https://drive.google.com/file/d/..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Custom File Name (Optional)
              </label>
              <input
                type="text"
                value={importName}
                onChange={(e) => setImportName(e.target.value)}
                placeholder="e.g., pitch-deck.pdf"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5 flex items-center gap-1">
                <FolderIcon className="w-3 h-3" />
                Destination Folder
              </label>
              <select
                value={targetFolderId}
                onChange={(e) => setTargetFolderId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-xs focus:outline-none"
              >
                <option value="">Global Drive (Root)</option>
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
              className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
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

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={importing || !importUrl.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-zinc-950 text-xs font-medium transition-colors disabled:opacity-50"
            >
              {importing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Importing to Vault...
                </>
              ) : (
                <>
                  Import to Global Drive
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Multi-Cloud Storage Connectors Grid */}
      <section className="space-y-3">
        <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
          Storage Backends & Connectors
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectors.map((c) => (
            <div
              key={c.name}
              className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] flex items-center justify-center text-indigo-500 shrink-0">
                  <HardDrive className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{c.name}</p>
                  <p className="text-xs text-zinc-500 truncate">{c.role}</p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono shrink-0 ${
                  c.active
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"
                }`}
              >
                {c.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
