"use client";

import { Toaster as SonnerToaster, toast as sonnerToast } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#0a0a0c",
          color: "#f4f1ea",
          border: "1px solid rgba(201,168,106,0.25)",
          borderRadius: "14px",
          fontFamily: "var(--font-sans)",
          fontSize: "13px",
        },
      }}
    />
  );
}

type ToastInput = string | { title?: React.ReactNode; description?: React.ReactNode };

export function toast(input: ToastInput) {
  if (typeof input === "string") {
    sonnerToast(input);
    return;
  }
  sonnerToast(input.title ?? "", {
    description: input.description,
  });
}
