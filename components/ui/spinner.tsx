"use client";

import { cn } from "@/lib/utils";

export function Spinner({
  className,
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div className={cn("flex items-center justify-center gap-3", className)}>
      <div className="ring-loader" />
      {label ? (
        <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-[#c9a86a]/60">
          {label}
        </p>
      ) : null}
    </div>
  );
}

export function ScreenLoader({
  label = "Initialising Ecosystem",
}: {
  label?: string;
}) {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-black">
      <div className="ring-loader" />
      <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-[#c9a86a]/60">
        {label}
      </p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-2xl border border-white/[0.05] bg-white/[0.03]", className)}
    />
  );
}
