"use client";

import React from "react";

interface MadeInIndiaBadgeProps {
  compact?: boolean;
  className?: string;
}

export default function MadeInIndiaBadge({
  compact = false,
  className = "",
}: MadeInIndiaBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 ${
        compact ? "px-2.5 py-0.5 text-[10px]" : "px-3 py-1 text-[11px]"
      } font-medium text-zinc-700 dark:text-zinc-200 ${className}`}
    >
      {/* Crisp Indian Tricolour Flag SVG with Ashoka Chakra */}
      <svg
        width={compact ? 16 : 18}
        height={compact ? 11 : 13}
        viewBox="0 0 27 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="rounded-[2px] shrink-0 ring-1 ring-black/10 dark:ring-white/10"
      >
        <rect width="27" height="6" fill="#FF9933" />
        <rect y="6" width="27" height="6" fill="#FFFFFF" />
        <rect y="12" width="27" height="6" fill="#138808" />
        <circle
          cx="13.5"
          cy="9"
          r="2.2"
          stroke="#000080"
          strokeWidth="0.6"
          fill="none"
        />
        <circle cx="13.5" cy="9" r="0.45" fill="#000080" />
        <g stroke="#000080" strokeWidth="0.32">
          <line x1="13.5" y1="6.8" x2="13.5" y2="11.2" />
          <line x1="11.3" y1="9" x2="15.7" y2="9" />
          <line x1="11.95" y1="7.45" x2="15.05" y2="10.55" />
          <line x1="15.05" y1="7.45" x2="11.95" y2="10.55" />
        </g>
      </svg>
      <span>Made in India</span>
    </span>
  );
}
