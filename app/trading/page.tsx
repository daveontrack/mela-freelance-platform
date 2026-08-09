"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BookOpen, Check, Crown, Radar, Timer, Zap } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useCommunities } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: Radar, title: "ICT Price Action", desc: "Institutional concepts broken into daily, digestible lessons." },
  { icon: Timer, title: "Daily Micro-Quiz", desc: "One question a day. Lock in the discipline." },
  { icon: Crown, title: "Weekly Leaderboard", desc: "Standings that keep the room honest." },
  { icon: Zap, title: "Live Sessions", desc: "Walkthroughs of the killzones with the room." },
];

export default function TradingPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { joined, toggleJoin } = useCommunities();
  const [joining, setJoining] = useState(false);
  const [count, setCount] = useState(12412);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
    import("@/services/users").then((m) =>
      m.getWaitlistCounts().then((c) => {
        if (c.trading) setCount(c.trading);
      })
    );
  }, [initializing, user, router]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const isJoined = joined.includes("trading");

  const handleToggle = async () => {
    setJoining(true);
    try {
      await toggleJoin("trading");
      toast({
        title: isJoined ? "Left the waitlist" : "You're on the list",
        description: isJoined ? "See you when the floor opens." : "We'll ping you the moment the floor opens.",
      });
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/dashboard" />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="flex flex-col gap-10 pt-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <div className="mb-4 flex items-center gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.5em] text-[#c9a86a]/70">
                Hub · Coming soon
              </span>
              <span className="rounded-full border border-[#c9a86a]/30 bg-[#c9a86a]/10 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#c9a86a]">
                Waitlist open
              </span>
            </div>
            <h1 className="font-display text-[clamp(3rem,7vw,5.5rem)] font-light leading-[0.95] text-[#f4f1ea]">
              Trad<span className="text-[#c9a86a]">ing</span>
            </h1>
            <p className="mt-5 font-sans text-[14px] font-light leading-relaxed text-white/55">
              Discipline, taught daily. Price action, micro-quizzes, leaderboards and live
              ICT sessions — opening soon to the ecosystem.
            </p>
          </div>
          <div className="glass-soft flex max-w-sm flex-col gap-4 rounded-3xl p-7">
            <p className="font-sans text-[12px] font-light text-white/50">
              <span className="font-semibold text-[#e6cca0]">{count.toLocaleString()}</span> humans
              are already waiting. Reserve your seat.
            </p>
            <button
              onClick={handleToggle}
              disabled={joining}
              className={cn(
                "flex h-12 items-center justify-center gap-2 rounded-xl font-sans text-[12px] font-semibold uppercase tracking-[0.2em] transition disabled:opacity-50",
                isJoined
                  ? "border border-[#c9a86a]/40 bg-[#c9a86a]/10 text-[#c9a86a] hover:border-[#c9a86a]/70"
                  : "text-black hover:brightness-110"
              )}
              style={isJoined ? undefined : { background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
            >
              {joining ? (
                <Spinner className="h-4 w-4 text-current" />
              ) : isJoined ? (
                <>
                  <Check className="h-4 w-4" /> On the waitlist
                </>
              ) : (
                "Join the waitlist"
              )}
            </button>
          </div>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.4 }}
                className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 transition hover:border-[#c9a86a]/30"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a86a]/25 bg-[#c9a86a]/10">
                  <Icon className="h-5 w-5 text-[#c9a86a]" />
                </span>
                <p className="mt-5 font-sans text-[14px] font-medium text-[#f4f1ea]">{f.title}</p>
                <p className="mt-1.5 font-sans text-[11px] font-light leading-relaxed text-white/45">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 rounded-3xl border border-[#c9a86a]/15 bg-[#c9a86a]/5 p-10 text-center">
          <BookOpen className="h-6 w-6 text-[#c9a86a]" />
          <p className="max-w-md font-sans text-[13px] font-light leading-relaxed text-white/55">
            While you wait, the <span className="text-[#c9a86a]">Trader Room</span> community is
            open — introduce yourself and meet your cohort.
          </p>
          <button
            onClick={() => router.push("/community/trading")}
            className="rounded-xl border border-[#c9a86a]/30 bg-[#c9a86a]/10 px-6 py-3 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/60"
          >
            Open the Trader Room
          </button>
        </div>
      </main>
    </div>
  );
}
