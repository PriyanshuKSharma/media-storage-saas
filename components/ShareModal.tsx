"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Lock,
  Globe,
  Eye,
  Download,
  MessageSquare,
  Pencil,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { ShareRole, VaultItem } from "@/types";

interface ShareModalProps {
  item: VaultItem | null;
  isOwner: boolean;
  onClose: () => void;
  onSave: (
    id: string,
    patch: { isPublic: boolean; shareRole: ShareRole }
  ) => Promise<void>;
}

const ROLE_OPTIONS: Array<{
  id: ShareRole;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "viewer",
    label: "Viewer (Read-Only)",
    desc: "Can preview inline only. Downloading and editing are blocked.",
    icon: Eye,
  },
  {
    id: "downloader",
    label: "Viewer + Download",
    desc: "Can preview inline and download a copy of the file.",
    icon: Download,
  },
  {
    id: "commenter",
    label: "Commenter (Review)",
    desc: "Can view, download, and inspect review details.",
    icon: MessageSquare,
  },
  {
    id: "editor",
    label: "Editor (Read & Write)",
    desc: "Signed-in collaborators with the link can rename and edit notes.",
    icon: Pencil,
  },
];

export default function ShareModal({
  item,
  isOwner,
  onClose,
  onSave,
}: ShareModalProps) {
  const [isPublic, setIsPublic] = useState(false);
  const [shareRole, setShareRole] = useState<ShareRole>("viewer");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!item) return;
    setIsPublic(Boolean(item.isPublic));
    const role = item.shareRole as ShareRole | undefined;
    setShareRole(
      role && ["viewer", "downloader", "commenter", "editor"].includes(role)
        ? role
        : "viewer"
    );
    setCopied(false);
    setSavedNotice(false);
  }, [item]);

  if (!item) return null;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/f/${item.id}`
      : `/f/${item.id}`;

  const handleApply = async (nextPublic: boolean, nextRole: ShareRole) => {
    if (!isOwner) return;
    setIsPublic(nextPublic);
    setShareRole(nextRole);
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave(item.id, { isPublic: nextPublic, shareRole: nextRole });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${item.name}`}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13131A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              Share &amp; Permissions
            </p>
            <h2 className="text-sm font-semibold truncate">{item.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Close share dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* General Access Toggle */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              General Access
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!isOwner || saving}
                onClick={() => handleApply(false, shareRole)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  !isPublic
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5 text-amber-500" />
                  Restricted (Private)
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Only you can open this file.
                </p>
              </button>

              <button
                type="button"
                disabled={!isOwner || saving}
                onClick={() => handleApply(true, shareRole)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isPublic
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Globe className="w-3.5 h-3.5 text-emerald-500" />
                  Anyone with Link
                </div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Public share with chosen role.
                </p>
              </button>
            </div>
          </div>

          {/* Role Permission Selector (when Public) */}
          {isPublic ? (
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Link Permission Level
              </p>
              <div className="space-y-2">
                {ROLE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = shareRole === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!isOwner || saving}
                      onClick={() => handleApply(true, opt.id)}
                      className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-colors ${
                        active
                          ? "border-indigo-500 bg-indigo-500/10"
                          : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          active ? "text-indigo-500" : "text-zinc-400"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold">{opt.label}</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          {opt.desc}
                        </p>
                      </div>
                      {active && (
                        <Check className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3.5 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                This file is currently <strong>Private</strong>. Switch General
                Access to <strong>Anyone with Link</strong> to share it with
                Read-Only, Download, Commenter, or Read &amp; Write permissions.
              </span>
            </div>
          )}

          {/* Share Link Bar */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                  <span>Saving permissions...</span>
                </>
              ) : savedNotice ? (
                <span className="text-emerald-500 font-medium">
                  Permissions updated
                </span>
              ) : (
                <span>
                  {isPublic
                    ? `Public · ${ROLE_OPTIONS.find((r) => r.id === shareRole)?.label}`
                    : "Private · Owner only"}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={!isPublic}
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
