import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Nebula HQ — Founder & Executive Admin Console",
  description:
    "Zero-knowledge multi-admin company console for Nebula Cloud Platform.",
};

/**
 * Isolated standalone shell for Nebula HQ (/hq and /hq/login).
 * Completely separate from the customer Nebula Vault UI and Clerk navigation.
 */
export default function NebulaHqLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 antialiased">
      {children}
    </div>
  );
}
