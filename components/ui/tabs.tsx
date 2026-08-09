"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Tabs({
  items,
  active,
  onChange,
  className,
}: {
  items: { key: string; label: React.ReactNode }[];
  active: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-1 overflow-x-auto no-scrollbar", className)}>
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            className={cn(
              "relative shrink-0 px-4 py-2.5 text-[11px] font-light uppercase tracking-[0.2em] transition-colors",
              isActive ? "text-[var(--color-ink)]" : "text-[var(--color-bone)]/45 hover:text-[var(--color-ink)]"
            )}
          >
            {item.label}
            {isActive && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute inset-x-2 -bottom-px h-px bg-gradient-to-r from-transparent via-[#c9a86a] to-transparent"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: React.ReactNode }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              "rounded-full px-4 py-1.5 text-[11px] font-light uppercase tracking-[0.15em] transition",
              isActive
                ? "bg-[#c9a86a]/15 text-[#e6cca0]"
                : "text-[var(--color-bone)]/50 hover:text-[var(--color-ink)]"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
