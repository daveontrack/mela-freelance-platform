"use client";

import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "block w-full border border-white/10 bg-white/[0.04] px-4 py-3 text-[14px] font-light text-[var(--color-ink)] placeholder:text-white/25 outline-none transition focus:border-[#c9a86a]/50",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "block w-full resize-none border border-white/10 bg-white/[0.04] px-4 py-3 text-[14px] font-light text-[var(--color-ink)] placeholder:text-white/25 outline-none transition focus:border-[#c9a86a]/50",
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export function Label({
  children,
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "mb-2 block text-[10px] font-light uppercase tracking-[0.2em] text-[var(--color-bone)]/50",
        className
      )}
      {...props}
    >
      {children}
    </label>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {hint ? (
        <p className="mt-2 text-[11px] font-light text-[var(--color-bone)]/35">{hint}</p>
      ) : null}
      {error ? <p className="mt-2 text-[12px] text-red-400">{error}</p> : null}
    </div>
  );
}

export function UnderlineInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "block w-full border-0 border-b border-[var(--color-bone)]/15 bg-transparent pb-3 text-[15px] font-light text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-bone)]/25 focus:border-[#c9a86a]",
        className
      )}
      {...props}
    />
  );
}
