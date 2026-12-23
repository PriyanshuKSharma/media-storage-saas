"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { Pencil, Check, Loader2, LogIn } from "lucide-react";

interface PublicShareEditorProps {
  itemId: string;
  initialName: string;
  initialDescription: string | null;
}

export default function PublicShareEditor({
  itemId,
  initialName,
  initialDescription,
}: PublicShareEditorProps) {
  const { isLoaded, isSignedIn } = useUser();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription || "");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      const res = await fetch(`/api/drive/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save changes");
      }
      setStatus("Saved changes to Nebula Vault.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  if (isLoaded && !isSignedIn) {
    return (
      <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
            <Pencil className="w-3.5 h-3.5" />
            Read &amp; Write Access Enabled
          </p>
          <p className="text-xs text-zinc-500">
            Sign in with your Nebula Vault account to edit this document&apos;s title and notes.
          </p>
        </div>
        <Link
          href={`/sign-in?redirect_url=/f/${itemId}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
        >
          <LogIn className="w-3.5 h-3.5" />
          Sign in to Edit
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-indigo-500/25 bg-white dark:bg-[#111116] p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
          <Pencil className="w-3.5 h-3.5" />
          Collaborator Editor (Read &amp; Write)
        </p>
        {status && (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-500">
            <Check className="w-3.5 h-3.5" />
            {status}
          </span>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-500">{error}</p>
      )}

      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-zinc-500 mb-1">
            Document Title
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-zinc-500 mb-1">
            Shared Notes / Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add collaborative notes or review updates..."
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
        Save Changes
      </button>
    </form>
  );
}
