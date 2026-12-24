"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Shield,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  UserPlus,
  KeyRound,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  Copy,
} from "lucide-react";
import {
  ADMIN_ROLES,
  AdminRole,
  ROLE_META,
  Permission,
} from "@/lib/hq/rbac";

interface AdminAccountRow {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
  totpEnabled?: boolean;
  lastLoginAt: string | null;
  createdBy: string | null;
  createdAt: string;
}

interface AdminAccessPanelProps {
  currentAdminId: string;
  currentRole: AdminRole;
  permissions: Permission[];
  onChanged?: () => void;
}

export default function AdminAccessPanel({
  currentAdminId,
  currentRole,
  permissions,
  onChanged,
}: AdminAccessPanelProps) {
  const canManageAdmins = permissions.includes("admins:manage");
  const [admins, setAdmins] = useState<AdminAccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create admin form
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<AdminRole>("operations");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Self password form
  const [showPwd, setShowPwd] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");

  // 2FA state
  const [show2fa, setShow2fa] = useState(false);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [backupRemaining, setBackupRemaining] = useState(0);
  const [setupQr, setSetupQr] = useState<string | null>(null);
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [freshBackupCodes, setFreshBackupCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [resetTarget, setResetTarget] = useState<AdminAccountRow | null>(null);
  const [resetReason, setResetReason] = useState("");

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const [admRes, tfaRes] = await Promise.all([
        fetch("/api/hq/admins"),
        fetch("/api/hq/2fa"),
      ]);
      if (admRes.ok) {
        const json = (await admRes.json()) as { admins: AdminAccountRow[] };
        setAdmins(json.admins || []);
      }
      if (tfaRes.ok) {
        const tfa = (await tfaRes.json()) as {
          enabled?: boolean;
          backupCodesRemaining?: number;
        };
        setTotpEnabled(Boolean(tfa.enabled));
        setBackupRemaining(Number(tfa.backupCodesRemaining) || 0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const begin2faSetup = async () => {
    setSubmitting(true);
    setNotice(null);
    setFreshBackupCodes(null);
    try {
      const res = await fetch("/api/hq/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "begin" }),
      });
      const json = (await res.json()) as {
        qrDataUrl?: string;
        secret?: string;
        pendingToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: "err", text: json.error || "Could not start 2FA setup." });
        return;
      }
      setSetupQr(json.qrDataUrl || null);
      setSetupSecret(json.secret || null);
      setPendingToken(json.pendingToken || null);
      setVerifyCode("");
    } finally {
      setSubmitting(false);
    }
  };

  const confirm2faSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingToken) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hq/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          pendingToken,
          code: verifyCode,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        backupCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: "err", text: json.error || "Invalid 6-digit code." });
        return;
      }
      setSetupQr(null);
      setSetupSecret(null);
      setPendingToken(null);
      setVerifyCode("");
      setFreshBackupCodes(json.backupCodes || []);
      setNotice({
        type: "ok",
        text: "2FA enabled! Save your 8 one-time backup codes below.",
      });
      await loadAdmins();
      onChanged?.();
    } finally {
      setSubmitting(false);
    }
  };

  const disable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hq/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disable",
          password: disablePassword,
          code: disableCode,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: json.error || "Could not disable 2FA." });
        return;
      }
      setDisablePassword("");
      setDisableCode("");
      setFreshBackupCodes(null);
      setNotice({ type: "ok", text: "Two-Factor Authentication disabled." });
      await loadAdmins();
      onChanged?.();
    } finally {
      setSubmitting(false);
    }
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hq/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          role: newRole,
          password: newPassword,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: json.error || "Failed to add admin." });
        return;
      }
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setShowAdd(false);
      setNotice({ type: "ok", text: "Admin account created with scrypt password hash." });
      await loadAdmins();
      onChanged?.();
    } finally {
      setSubmitting(false);
    }
  };

  const updateAdmin = async (
    id: string,
    payload: { role?: AdminRole; isActive?: boolean }
  ) => {
    setNotice(null);
    const res = await fetch("/api/hq/admins", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setNotice({ type: "err", text: json.error || "Update failed." });
      return;
    }
    setNotice({ type: "ok", text: "Admin permissions updated." });
    await loadAdmins();
    onChanged?.();
  };

  const confirmFounder2faReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hq/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: resetTarget.id,
          resetTwoFactor: true,
          resetReason,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: json.error || "2FA reset failed." });
        return;
      }
      setNotice({
        type: "ok",
        text: `2FA reset for ${resetTarget.email} and logged to Admin Audit Log.`,
      });
      setResetTarget(null);
      setResetReason("");
      await loadAdmins();
      onChanged?.();
    } finally {
      setSubmitting(false);
    }
  };

  const deleteAdmin = async (id: string) => {
    setNotice(null);
    const res = await fetch(`/api/hq/admins?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setNotice({ type: "err", text: json.error || "Delete failed." });
      return;
    }
    setNotice({ type: "ok", text: "Admin account removed." });
    await loadAdmins();
    onChanged?.();
  };

  const updateOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/hq/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword: nextPassword,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: json.error || "Password update failed." });
        return;
      }
      setCurrentPassword("");
      setNextPassword("");
      setShowPwd(false);
      setNotice({ type: "ok", text: "Your password has been updated securely." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-semibold">
              Multi-Admin Access, RBAC &amp; Two-Factor Auth (2FA)
            </h2>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Salted scrypt passwords + optional TOTP Authenticator · Your role:{" "}
            <span className="font-mono font-semibold text-indigo-500 uppercase">
              {currentRole}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShow2fa((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${
              totpEnabled
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {totpEnabled ? "2FA Active" : "Setup 2FA"}
          </button>
          <button
            onClick={() => setShowPwd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Change Password
          </button>
          {canManageAdmins && (
            <button
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Admin
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`mx-4 mt-4 rounded-xl border px-3.5 py-2.5 flex items-center gap-2 text-xs ${
            notice.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* 2FA Setup / Management Drawer */}
      {show2fa && (
        <div className="m-4 p-4 rounded-xl border border-indigo-500/25 bg-zinc-50 dark:bg-[#18181B] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Authenticator App Two-Factor Authentication (TOTP)
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Compatible with Google Authenticator, Authy, 1Password, and Apple Passwords.
              </p>
            </div>
            {totpEnabled && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-500">
                ENABLED · {backupRemaining} backup codes left
              </span>
            )}
          </div>

          {freshBackupCodes && freshBackupCodes.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-amber-400">
                  Save These 8 One-Time Backup Codes (Shown Once Only)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(freshBackupCodes.join("\n"));
                    setNotice({ type: "ok", text: "Backup codes copied to clipboard." });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[11px] font-medium"
                >
                  <Copy className="w-3 h-3" />
                  Copy All
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                {freshBackupCodes.map((c) => (
                  <div
                    key={c}
                    className="px-2.5 py-1.5 rounded-lg bg-black/25 text-center text-zinc-100 border border-amber-500/20"
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!totpEnabled ? (
            !setupQr ? (
              <button
                type="button"
                disabled={submitting}
                onClick={begin2faSetup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Smartphone className="w-3.5 h-3.5" />
                )}
                Generate Authenticator QR Code
              </button>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4 flex flex-col items-center gap-2">
                  <img
                    src={setupQr}
                    alt="Nebula HQ 2FA QR Code"
                    className="w-44 h-44 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white p-2"
                  />
                  {setupSecret && (
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(setupSecret);
                        setNotice({ type: "ok", text: "Setup key copied." });
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-400 hover:text-indigo-400"
                    >
                      <Copy className="w-3 h-3" />
                      {setupSecret}
                    </button>
                  )}
                </div>
                <form
                  onSubmit={confirm2faSetup}
                  className="md:col-span-8 space-y-3"
                >
                  <p className="text-xs text-zinc-500">
                    1. Scan the QR code with Google Authenticator or Authy (or copy the
                    manual Base32 setup key).
                    <br />
                    2. Enter the 6-digit code shown in your app to activate 2FA and
                    generate 8 recovery backup codes.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="6-digit code"
                      className="w-40 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-sm font-mono tracking-widest text-center"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                      Verify &amp; Enable 2FA
                    </button>
                  </div>
                </form>
              </div>
            )
          ) : (
            <form
              onSubmit={disable2fa}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1"
            >
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  6-Digit Code or Backup Code
                </label>
                <input
                  type="text"
                  required
                  value={disableCode}
                  onChange={(e) => setDisableCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-semibold"
              >
                Disable 2FA
              </button>
            </form>
          )}
        </div>
      )}

      {showPwd && (
        <form
          onSubmit={updateOwnPassword}
          className="m-4 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={nextPassword}
              onChange={(e) => setNextPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
            Update Password
          </button>
        </form>
      )}

      {showAdd && canManageAdmins && (
        <form
          onSubmit={createAdmin}
          className="m-4 p-4 rounded-xl border border-indigo-500/25 bg-indigo-500/5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">Full Name</label>
            <input
              required
              placeholder="e.g. Rohan Mehta"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">Admin Email</label>
            <input
              type="email"
              required
              placeholder="finance@nebulavault.in"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">RBAC Role</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as AdminRole)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            >
              {ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">Initial Password</label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Min 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
            Create Admin
          </button>
        </form>
      )}

      {resetTarget && canManageAdmins && (
        <form
          onSubmit={confirmFounder2faReset}
          className="m-4 p-4 rounded-xl border border-amber-500/35 bg-amber-500/10 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <ShieldOff className="w-4 h-4" />
              Founder 2FA Reset Override — {resetTarget.name} ({resetTarget.email})
            </p>
            <button
              type="button"
              onClick={() => {
                setResetTarget(null);
                setResetReason("");
              }}
              className="text-[11px] text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </button>
          </div>
          <p className="text-[11px] text-zinc-400">
            This immediately disables TOTP 2FA and invalidates all backup codes for this
            admin so they can sign in with their password and re-enroll. Recorded in
            Admin Audit Log.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Audit reason (optional, e.g. Lost phone / locked out)"
              value={resetReason}
              onChange={(e) => setResetReason(e.target.value)}
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldOff className="w-3.5 h-3.5" />
              )}
              Confirm Reset 2FA
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {loading ? (
          <div className="p-6 text-center text-xs text-zinc-500">
            Loading admin accounts...
          </div>
        ) : admins.length === 0 ? (
          <div className="p-6 text-center text-xs text-zinc-500">
            Connect DATABASE_URL to enable multi-admin accounts.
          </div>
        ) : (
          admins.map((adm) => {
            const meta = ROLE_META[adm.role] || ROLE_META.viewer;
            const isSelf = adm.id === currentAdminId;
            return (
              <div
                key={adm.id}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{adm.name}</span>
                    {isSelf && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-400 text-[10px] font-mono">
                        YOU
                      </span>
                    )}
                    {adm.totpEnabled && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-mono">
                        2FA ON
                      </span>
                    )}
                    {!adm.isActive && (
                      <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px] font-mono">
                        DISABLED
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    {adm.email}
                    {adm.lastLoginAt
                      ? ` · Last login ${new Date(adm.lastLoginAt).toLocaleDateString()}`
                      : " · Never signed in"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {canManageAdmins ? (
                    <select
                      value={adm.role}
                      onChange={(e) =>
                        updateAdmin(adm.id, { role: e.target.value as AdminRole })
                      }
                      className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-[11px]"
                    >
                      {ADMIN_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_META[r].label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-mono ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  )}

                  {canManageAdmins && !isSelf && (
                    <>
                      {adm.totpEnabled && (
                        <button
                          onClick={() => {
                            setResetTarget(adm);
                            setResetReason("");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 text-[11px]"
                          title="Founder override: reset 2FA for locked-out admin"
                        >
                          <ShieldOff className="w-3 h-3" />
                          Reset 2FA
                        </button>
                      )}
                      <button
                        onClick={() =>
                          updateAdmin(adm.id, { isActive: !adm.isActive })
                        }
                        className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        {adm.isActive ? "Disable" : "Enable"}
                      </button>
                      <button
                        onClick={() => deleteAdmin(adm.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-500"
                        title="Delete admin account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
