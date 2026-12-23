"use client";

import React, { useState } from "react";
import { Mail, MessageSquare, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import PublicInfoLayout from "@/components/PublicInfoLayout";

export default function ContactUsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Enterprise & Pricing");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <PublicInfoLayout
      eyebrow="Nebula Cloud Support"
      title="Contact Us"
      description="Reach the Nebula Vault engineering and enterprise team for custom storage quotas, SSO integration, or technical support."
      accent="rose"
      icon={<Mail className="w-6 h-6" />}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 sm:p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h2 className="text-lg font-semibold">Message Received</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                Thanks, {name}. Our Nebula Cloud Platform team will respond to{" "}
                <span className="font-mono text-zinc-900 dark:text-zinc-100">
                  {email}
                </span>{" "}
                within one business day.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage("");
                }}
                className="mt-2 px-4 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Priyanshu Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option>Enterprise &amp; Pricing</option>
                  <option>Drive Sync &amp; Technical Support</option>
                  <option>Google Drive / Cloud Connectors</option>
                  <option>Security &amp; Compliance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Message
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your team size, storage footprint, or technical question..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Send Message
              </button>
            </form>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 space-y-3">
            <Clock className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-semibold">Response SLAs</h3>
            <ul className="text-xs text-zinc-600 dark:text-zinc-400 space-y-2">
              <li>Basic Plan: Community &amp; Help Center (48h)</li>
              <li>Professional Plan: Priority Email Support (12h)</li>
              <li>Enterprise Plan: Dedicated Account Manager (2h)</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111116] p-6 space-y-3">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="text-sm font-semibold">Parent Company</h3>
            <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Nebula Vault is built and operated by the Nebula Cloud Platform
              engineering group alongside Nebula Command Centre.
            </p>
          </div>
        </div>
      </div>
    </PublicInfoLayout>
  );
}
