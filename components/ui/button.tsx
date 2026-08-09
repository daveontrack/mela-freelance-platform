"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

type Variant = "gold" | "outline" | "ghost" | "dark" | "glass" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  gold: "bg-[#c9a86a] text-black hover:bg-[#e6cca0] border border-transparent",
  outline:
    "border border-[var(--color-bone)]/20 text-[var(--color-bone)]/80 hover:border-[#c9a86a]/50 hover:text-[#e6cca0] bg-transparent",
  ghost: "text-[var(--color-bone)]/60 hover:text-[var(--color-ink)] hover:bg-white/[0.04]",
  dark: "bg-[var(--color-ink)] text-black hover:bg-white border border-transparent",
  glass:
    "border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-[#e6cca0] hover:bg-[#c9a86a]/20",
  danger: "border border-red-500/30 text-red-400 hover:bg-red-500/10",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[11px] gap-1.5",
  md: "h-11 px-5 text-[12px] gap-2",
  lg: "h-14 px-7 text-[13px] gap-2.5",
  icon: "h-8 w-8",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "gold", size = "md", loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center rounded-sm font-medium uppercase tracking-[0.18em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export function GoldShimmerButton({
  className,
  loading,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl p-[1.5px] disabled:opacity-60",
        className
      )}
      style={{
        background: "linear-gradient(90deg, #b08d55, #c9a86a, #e6cca0, #c9a86a, #b08d55)",
        backgroundSize: "200% 100%",
        animation: "shimmer-border 3s ease-in-out infinite",
      }}
    >
      <span className="relative flex h-14 items-center justify-center gap-3 rounded-[calc(1rem-1.5px)] bg-[#06060a] transition group-hover:bg-[#06060a]/60">
        {loading ? <Loader2 className="h-5 w-5 animate-spin text-[#c9a86a]" /> : children}
      </span>
    </button>
  );
}
