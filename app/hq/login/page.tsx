"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  Loader2,
  AlertCircle,
  Smartphone,
  ArrowLeft,
} from "lucide-react";
import NebulaLogo from "@/components/hq/HqLogo";

export default function FounderLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/hq/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        requiresTwoFactor?: boolean;
        challengeToken?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      if (data.requiresTwoFactor && data.challengeToken) {
        setChallengeToken(data.challengeToken);
        setTotpCode("");
        return;
      }
      router.push("/hq");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleTotpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/hq/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken, totpCode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code.");
        return;
      }
      router.push("/hq");
      router.refresh();
    } catch {
      setError("Network error while verifying 2FA.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#09090B] text-zinc-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#111116] p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <NebulaLogo size={38} />
          <div>
            <h1 className="text-base font-semibold tracking-tight">
              Nebula HQ
            </h1>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-indigo-400">
              Multi-Admin RBAC Console
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Zero-Knowledge Privacy Enforced:</strong> Nebula HQ manages
            quotas, finance, traffic, sales, and marketing without ever
            accessing user file names or contents.
          </span>
        </div>

        {!challengeToken ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="genai.priyanshuksharma@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-800 bg-[#18181F] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-800 bg-[#18181F] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              {loading ? "Signing in..." : "Sign in to Nebula HQ"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleTotpSubmit} className="space-y-4">
            <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-indigo-200">
              <Smartphone className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
              <span>
                Two-Factor Authentication is enabled for <strong>{email}</strong>.
                Enter the 6-digit code from Google Authenticator / Authy, or a
                one-time backup code.
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Authenticator or Backup Code
              </label>
              <input
                type="text"
                required
                autoFocus
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456 or ABCD-EFGH"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-800 bg-[#18181F] text-sm font-mono tracking-widest text-center text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {loading ? "Verifying..." : "Verify & Continue"}
            </button>

            <button
              type="button"
              onClick={() => {
                setChallengeToken(null);
                setError(null);
              }}
              className="w-full py-2 text-xs text-zinc-400 hover:text-zinc-200 flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to password sign-in
            </button>
          </form>
        )}

        <p className="text-[11px] font-mono text-zinc-500 text-center">
          Database-backed scrypt + optional TOTP 2FA · RFC 6238
        </p>
      </div>
    </div>
  );
}
