"use client";

import { cn } from "@/lib/utils";

export function Avatar({
  src,
  label,
  className,
  fallbackClass,
}: {
  src?: string | null;
  label?: string | null;
  className?: string;
  fallbackClass?: string;
}) {
  const isUrl = typeof src === "string" && /^https?:\/\//.test(src);
  const isData = typeof src === "string" && src.startsWith("data:");
  const showImage = isUrl || isData;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#c9a86a]/20 bg-[#c9a86a]/10 text-2xl",
        className
      )}
    >
      {showImage ? (
        <img src={src as string} alt={label ?? "avatar"} className="h-full w-full object-cover" />
      ) : (
        <span className={cn("flex h-full w-full items-center justify-center", fallbackClass)}>
          {src || label || "👋"}
        </span>
      )}
    </span>
  );
}
