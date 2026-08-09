"use client";

import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[24px] border border-white/[0.06] bg-[linear-gradient(135deg,rgba(255,255,255,0.03),rgba(0,0,0,0.55))] backdrop-blur-xl",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.15em]",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function GoldBadge({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Badge
      className={cn(
        "border-[#c9a86a]/25 bg-[#c9a86a]/10 text-[#e6cca0]",
        className
      )}
    >
      {children}
    </Badge>
  );
}
