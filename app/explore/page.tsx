"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Briefcase, Package, TrendingUp, type LucideIcon } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { DashboardHeader } from "@/components/layout/headers";
import { WarpPortal } from "@/components/layout/warp-portal";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import type { HubKey } from "@/types";
import { HUBS } from "@/types";

const HUB_ICONS: Record<HubKey, LucideIcon> = {
  freelancing: Briefcase,
  dropshipping: Package,
  trading: TrendingUp,
};

const HUB_PATHS: Record<HubKey, string> = {
  freelancing: "/freelancing",
  dropshipping: "/community/dropshipping",
  trading: "/trading",
};

const HUB_BLURB: Record<HubKey, string> = {
  freelancing:
    "The freelance marketplace. Offer a skill, hire talent, or invoice in ETB — all under one roof.",
  dropshipping:
    "The merchant room. Source local, sell global, deliver fast. Store builder and delivery partners included.",
  trading:
    "The trader room. Discipline taught daily — micro-quizzes, leaderboards and live ICT sessions.",
};

const HUB_STATS: Record<HubKey, [string, string, string]> = {
  freelancing: ["3.4k live projects", "1.2k freelancers", "$4.2m paid"],
  dropshipping: ["9k merchants", "120 suppliers", "48hr delivery"],
  trading: ["3.1k traders", "128 signals", "daily quizzes"],
};

export default function ExplorePage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const [entering, setEntering] = useState<HubKey | null>(null);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
  }, [initializing, user, router]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <DashboardHeader />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="pt-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">
            The network
          </p>
          <h1 className="mt-3 font-display text-4xl font-light text-[#f4f1ea]">
            Explore the ecosystem
          </h1>
          <p className="mt-3 max-w-lg font-sans text-[13px] font-light leading-relaxed text-white/45">
            Three communities, one sovereign handle. Walk through any door — your identity,
            score and balance travel with you.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {(Object.keys(HUBS) as HubKey[]).map((hub, i) => {
            const h = HUBS[hub];
            const Icon = HUB_ICONS[hub];
            return (
              <motion.div
                key={hub}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.5, ease: "easeOut" }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.07] bg-white/[0.02] p-7 transition hover:border-[#c9a86a]/30"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-70"
                  style={{ background: `linear-gradient(90deg, transparent, ${h.color}, transparent)` }}
                />
                <div
                  className="pointer-events-none absolute -bottom-20 -right-20 h-52 w-52 rounded-full opacity-0 blur-3xl transition duration-500 group-hover:opacity-25"
                  style={{ background: `radial-gradient(circle, ${h.color}, transparent 70%)` }}
                />
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: `${h.color}1a`, border: `1px solid ${h.color}40` }}>
                    <Icon className="h-6 w-6" style={{ color: h.color }} />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/25">
                    {hub}
                  </span>
                </div>
                <h2 className="mt-6 font-display text-2xl font-light text-[#f4f1ea]">{h.title}</h2>
                <p className="mt-3 flex-1 font-sans text-[12px] font-light leading-relaxed text-white/45">
                  {HUB_BLURB[hub]}
                </p>
                <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-5">
                  {HUB_STATS[hub].map((s) => (
                    <span key={s} className="font-sans text-[10px] font-light text-white/40">
                      {s}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => setEntering(hub)}
                  className="mt-6 flex items-center justify-center gap-2 rounded-2xl border py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.25em] text-[#f4f1ea] transition group-hover:border-[#c9a86a]/50 group-hover:bg-[#c9a86a]/10"
                  style={{ borderColor: `${h.color}33` }}
                >
                  Enter {h.title}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" style={{ color: h.color }} />
                </button>
              </motion.div>
            );
          })}
        </div>
      </main>

      <AnimatePresence>
        {entering && (
          <WarpPortal hub={entering} active={Boolean(entering)} onDone={() => router.push(HUB_PATHS[entering])} />
        )}
      </AnimatePresence>
    </div>
  );
}
