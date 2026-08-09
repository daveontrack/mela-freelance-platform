"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  MessageSquare,
  Package,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing, useMessaging } from "@/hooks/use-ecosystem";
import { DashboardHeader } from "@/components/layout/headers";
import { WarpPortal } from "@/components/layout/warp-portal";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { formatMoney } from "@/lib/utils";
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

const HUB_SUB: Record<HubKey, [string, string]> = {
  freelancing: ["Live jobs · 3.4k+ projects", "Post a project, hire or get hired."],
  dropshipping: ["Merchant room · 9k members", "Source local, sell global, deliver fast."],
  trading: ["Trader room · 3.1k members", "Discipline taught daily — live ICT sessions."],
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function ProgressRing({ value, size = 96, stroke = 6 }: { value: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          style={{ transition: "stroke-dashoffset 1.2s ease" }}
        />
        <defs>
          <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e6cca0" />
            <stop offset="100%" stopColor="#c9a86a" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-sans text-lg font-semibold text-[#f4f1ea]">{Math.round(value)}</span>
        <span className="text-[9px] uppercase tracking-widest text-white/35">mela</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { myGigs, invoices } = useFreelancing();
  const { conversations } = useMessaging();

  const [entering, setEntering] = useState<HubKey | null>(null);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
    else if (profile && !profile.username) router.replace("/onboarding/username");
  }, [initializing, user, profile, router]);

  const unread = useMemo(() => conversations.reduce((n, c) => n + c.unread, 0), [conversations]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const earnings = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + (i.items?.reduce((t, it) => t + it.quantity * it.rate, 0) ?? 0), 0);
  const paidGigs = myGigs.filter((g) => g.status === "active").length;

  const enter = (hub: HubKey) => setEntering(hub);
  const onWarpDone = (hub: HubKey) => {
    router.push(HUB_PATHS[hub]);
    setEntering(null);
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <DashboardHeader />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
          {/* Left column */}
          <div className="flex flex-col gap-10">
            <div>
              <h1 className="font-display text-4xl font-light text-[#f4f1ea]">
                {greeting()}, <span className="text-[#c9a86a]">@{profile.username}</span>
              </h1>
              <p className="mt-2 font-sans text-[13px] font-light text-white/45">
                The network is quiet — for now. Here's your command deck.
              </p>
            </div>

            {/* Boost business card */}
            <div className="glass-soft relative overflow-hidden rounded-3xl p-7">
              <div
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
                style={{ background: "radial-gradient(circle, rgba(201,168,106,0.5), transparent 70%)" }}
              />
              <div className="relative flex flex-col gap-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#c9a86a]/25 bg-[#c9a86a]/10">
                    <Sparkles className="h-5 w-5 text-[#c9a86a]" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-light text-[#f4f1ea]">
                      Boost your business with the freelance market.
                    </h2>
                    <p className="mt-1 font-sans text-[13px] font-light text-white/45">
                      Offer a skill or find the exact person for your project.
                    </p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    onClick={() => router.push("/freelancing/wizard")}
                    className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-left transition hover:border-[#c9a86a]/40 hover:bg-[#c9a86a]/5"
                  >
                    <span className="font-sans text-[13px] font-medium text-[#f4f1ea]">
                      Offer a skill for work
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#c9a86a]/60 transition group-hover:translate-x-1" />
                  </button>
                  <button
                    onClick={() => router.push("/freelancing/marketplace")}
                    className="group flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 text-left transition hover:border-[#c9a86a]/40 hover:bg-[#c9a86a]/5"
                  >
                    <span className="font-sans text-[13px] font-medium text-[#f4f1ea]">
                      Find talent for a project
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#c9a86a]/60 transition group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            </div>

            {/* Hub entries */}
            <div>
              <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">
                Enter a community
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {(Object.keys(HUBS) as HubKey[]).map((hub) => {
                  const h = HUBS[hub];
                  const Icon = HUB_ICONS[hub];
                  const sub = HUB_SUB[hub];
                  return (
                    <motion.button
                      key={hub}
                      whileHover={{ y: -4 }}
                      transition={{ type: "spring", stiffness: 300, damping: 24 }}
                      onClick={() => enter(hub)}
                      className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-left transition hover:border-[#c9a86a]/30"
                    >
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-60"
                        style={{ background: `linear-gradient(90deg, transparent, ${h.color}, transparent)` }}
                      />
                      <div
                        className="pointer-events-none absolute -bottom-16 -right-16 h-40 w-40 rounded-full opacity-0 blur-3xl transition group-hover:opacity-25"
                        style={{ background: `radial-gradient(circle, ${h.color}, transparent 70%)` }}
                      />
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: `${h.color}1a`, border: `1px solid ${h.color}40` }}>
                        <Icon className="h-5 w-5" style={{ color: h.color }} />
                      </div>
                      <div className="mt-4">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.35em]" style={{ color: h.color }}>
                          {h.title}
                        </p>
                        <p className="mt-1 font-sans text-[11px] font-light text-white/40">{sub[0]}</p>
                        <p className="mt-0.5 font-sans text-[11px] font-light text-white/30">{sub[1]}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column */}
          <aside className="flex flex-col gap-6">
            <div className="glass-soft rounded-3xl p-6">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img
                    src={user.photoURL ?? profile.avatar ?? `https://i.pravatar.cc/128?u=${profile.username}`}
                    alt={profile.username}
                    className="h-16 w-16 rounded-full border border-[#c9a86a]/30 object-cover"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-[#0a090b] bg-emerald-400" />
                </div>
                <div>
                  <p className="font-display text-lg font-light text-[#f4f1ea]">@{profile.username}</p>
                  <p className="font-sans text-[11px] text-white/40">{profile.bio || "Builder in the ecosystem"}</p>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-center">
                <ProgressRing value={profile.score % 100} />
              </div>
              <div className="mt-4 text-center">
                <p className="font-sans text-[11px] font-light text-white/40">
                  <span className="font-semibold text-[#e6cca0]">{profile.score}</span> mela · level{" "}
                  {Math.floor(profile.score / 100) + 1}
                </p>
              </div>
            </div>

            <div className="glass-soft rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Your world</p>
                <TrendingUp className="h-3.5 w-3.5 text-[#c9a86a]/60" />
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
                <div>
                  <dt className="font-sans text-[10px] uppercase tracking-widest text-white/35">Live gigs</dt>
                  <dd className="mt-1 font-display text-2xl font-light text-[#f4f1ea]">{myGigs.length}</dd>
                </div>
                <div>
                  <dt className="font-sans text-[10px] uppercase tracking-widest text-white/35">Active</dt>
                  <dd className="mt-1 font-display text-2xl font-light text-[#f4f1ea]">{paidGigs}</dd>
                </div>
                <div>
                  <dt className="font-sans text-[10px] uppercase tracking-widest text-white/35">Invoiced</dt>
                  <dd className="mt-1 font-display text-2xl font-light text-[#f4f1ea]">
                    {invoices.length}
                  </dd>
                </div>
                <div>
                  <dt className="font-sans text-[10px] uppercase tracking-widest text-white/35">Paid</dt>
                  <dd className="mt-1 font-display text-2xl font-light text-[#f4f1ea]">
                    {formatMoney(earnings, "ETB")}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="glass-soft rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Messages</p>
                <MessageSquare className="h-3.5 w-3.5 text-[#c9a86a]/60" />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="font-sans text-[12px] font-light text-white/50">
                  {conversations.length} conversations
                </span>
                {unread > 0 && (
                  <span className="rounded-full bg-[#c9a86a]/20 px-2.5 py-1 text-[10px] font-semibold text-[#c9a86a]">
                    {unread} unread
                  </span>
                )}
              </div>
              <button
                onClick={() => router.push("/chat")}
                className="mt-4 w-full rounded-2xl border border-[#c9a86a]/20 bg-[#c9a86a]/5 px-5 py-3 text-center font-sans text-[11px] font-semibold uppercase tracking-[0.25em] text-[#f4f1ea] transition hover:border-[#c9a86a]/50"
              >
                Open messages
              </button>
            </div>
          </aside>
        </div>
      </main>

      <AnimatePresence>
        {entering && (
          <WarpPortal hub={entering} active={Boolean(entering)} onDone={() => onWarpDone(entering)} />
        )}
      </AnimatePresence>
    </div>
  );
}
