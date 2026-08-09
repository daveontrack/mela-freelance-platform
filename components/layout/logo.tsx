"use client";

import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";

const GOLD = "mela-logo-gold";

export function Logo({
  to,
  className,
  compact,
}: {
  to?: string;
  className?: string;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const href = to ?? (user ? "/dashboard" : "/");
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="MELA — One identity, every community"
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        <span className="absolute inset-0 rotate-45 rounded-[8px] border border-[#c9a86a]/40 transition-transform duration-500 group-hover:rotate-[135deg]" />
        <span className="absolute inset-[6px] rotate-45 rounded-[5px] border border-[#e6cca0]/50" />
        <svg viewBox="0 0 64 64" className="relative h-[52%] w-[52%]" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={GOLD} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#e6cca0" />
              <stop offset="0.55" stopColor="#c9a86a" />
              <stop offset="1" stopColor="#b08d55" />
            </linearGradient>
          </defs>
          <path d="M17 47V29L32 20.5L47 29V47" stroke={`url(#${GOLD})`} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="14" r="2.2" fill={`url(#${GOLD})`} />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[20px] font-light tracking-[0.12em] text-[var(--color-ink)]">
          MELA
        </span>
      )}
    </Link>
  );
}
