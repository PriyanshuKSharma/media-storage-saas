import React from "react";

interface NebulaLogoProps {
  size?: number;
  className?: string;
}

/**
 * Unified Nebula Parent-Company Emblem
 * Architectural hexagonal orbital prism + luminous core.
 * Shared across Nebula Cloud (Command Centre) and Nebula Vault (Global Drive).
 */
export function NebulaLogo({ size = 32, className = "" }: NebulaLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="nebula-prism"
          x1="4"
          y1="4"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      {/* Subtle precision container */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        className="fill-zinc-950 dark:fill-zinc-900 stroke-zinc-800 dark:stroke-zinc-700/80"
        strokeWidth="1.25"
      />
      {/* Outer architectural hexagon */}
      <path
        d="M20 7.5L30.8 13.75V26.25L20 32.5L9.2 26.25V13.75L20 7.5Z"
        stroke="url(#nebula-prism)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Inner faceted N-orbit */}
      <path
        d="M14.5 25V15L25.5 25V15"
        stroke="#FAFAFA"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Luminous orbital core node */}
      <circle cx="20" cy="20" r="2.1" fill="#38BDF8" />
    </svg>
  );
}

export default NebulaLogo;
