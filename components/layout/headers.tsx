"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, CircleUserRound, LogOut, MessageSquare, Users, Zap } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

function PillButton({
  onClick,
  children,
  className,
  label,
}: {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-widest transition-all duration-200",
        className
      )}
    >
      {children}
    </button>
  );
}

export function DashboardHeader() {
  const router = useRouter();
  const { user, profile, signOut } = useAuth();

  return (
    <header
      className="sticky top-0 z-30 border-b border-white/[0.04]"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "saturate(180%) blur(28px)" }}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Logo />
        <div className="flex flex-wrap items-center gap-2">
          <PillButton
            onClick={() => router.push("/explore")}
            label="Explore the network"
            className="border-[#c9a86a]/15 bg-[#c9a86a]/5 text-[#c9a86a]/70 hover:border-[#c9a86a]/40"
          >
            <Users className="h-3.5 w-3.5" />
            Explore
          </PillButton>
          <PillButton
            onClick={() => router.push("/chat")}
            label="Open messages"
            className="border-[#c9a86a]/15 bg-[#c9a86a]/5 text-[#c9a86a]/70 hover:border-[#c9a86a]/40"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Messages
          </PillButton>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex flex-col items-end">
            <span className="font-sans text-[11px] font-medium text-[var(--color-bone)]/80">
              @{profile?.username ?? user?.displayName ?? "builder"}
            </span>
            <div className="mt-0.5 flex items-center gap-1">
              <Zap className="h-3 w-3 text-[#c9a86a]" />
              <span className="font-sans text-[10px] font-medium tracking-widest text-[#c9a86a]/80">
                {profile?.score ?? 0} mela
              </span>
            </div>
          </div>
          <button
            onClick={() => router.push("/profile")}
            aria-label="Open profile"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[var(--color-bone)]/40 transition hover:text-[#c9a86a]"
          >
            <CircleUserRound className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
            aria-label="Sign out"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[var(--color-bone)]/40 transition hover:text-[#c9a86a]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function SimpleHeader({
  backTo = "/dashboard",
  right,
}: {
  backTo?: string;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  const { signOut } = useAuth();
  return (
    <header
      className="sticky top-0 z-30 border-b border-white/[0.04]"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "saturate(180%) blur(28px)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Logo />
        <div className="flex items-center gap-3">
          {right}
          <button
            onClick={() => router.push(backTo)}
            className="inline-flex items-center gap-2 rounded-full glass-soft px-4 py-2 text-[11px] font-light uppercase tracking-[0.22em] text-[var(--color-bone)]/70 transition hover:text-[var(--color-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <button
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
            aria-label="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[var(--color-bone)]/40 transition hover:text-[#c9a86a]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
