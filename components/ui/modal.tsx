"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onClose,
  children,
  title,
  eyebrow,
  className,
  align = "center",
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: React.ReactNode;
  eyebrow?: string;
  className?: string;
  align?: "center" | "bottom";
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={cn(
            "fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm",
            align === "bottom" ? "items-end sm:items-center" : "items-center"
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={cn(
              "relative w-full overflow-hidden rounded-[30px] border border-[#c9a86a]/20 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(0,0,0,0.92))] p-6 shadow-[0_0_80px_rgba(0,0,0,0.5)] backdrop-blur-[30px]",
              wide ? "max-w-2xl" : "max-w-md",
              className
            )}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 220, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || eyebrow) && (
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  {eyebrow && (
                    <p className="text-[10px] uppercase tracking-[0.35em] text-[#c9a86a]/70">
                      {eyebrow}
                    </p>
                  )}
                  {title && (
                    <h3 className="mt-1 font-display text-[1.4rem] font-light tracking-[-0.02em] text-[var(--color-ink)]">
                      {title}
                    </h3>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="rounded-full border border-white/10 bg-white/5 p-2 text-white/45 transition hover:text-[#c9a86a]"
                  aria-label="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
