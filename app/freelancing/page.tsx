"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Tabs } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";
import { HubFeed } from "@/components/freelancing/hub-feed";
import { HubMarketplace } from "@/components/freelancing/hub-marketplace";
import { HubDirectory } from "@/components/freelancing/hub-directory";
import { HubMyGigs } from "@/components/freelancing/hub-my-gigs";

const HUB_TABS = [
  { key: "feed", label: "Feed" },
  { key: "marketplace", label: "Marketplace" },
  { key: "directory", label: "Directory" },
  { key: "mygigs", label: "My Gigs" },
];

export default function FreelancingHubPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { feed, gigs, freelancers, loading } = useFreelancing();
  const [tab, setTab] = useState("feed");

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
      <SimpleHeader backTo="/dashboard" />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        {/* Hero */}
        <div className="flex flex-col gap-8 pt-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.5em] text-[#c9a86a]/70">
              Hub · Live
            </p>
            <h1 className="font-display text-[clamp(3rem,7vw,5.5rem)] font-light leading-[0.95] text-[#f4f1ea]">
              Freelanc<span className="text-[#c9a86a]">ing</span>
            </h1>
            <p className="mt-5 font-sans text-[14px] font-light leading-relaxed text-white/55">
              The freelance market for the ecosystem. Post a project, hire vetted talent,
              or offer your skills — payments and invoices built in.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-6 lg:gap-10">
            {[
              ["3.4k", "live projects"],
              ["1.2k", "freelancers"],
              ["$4.2m", "paid out"],
            ].map(([n, label]) => (
              <div key={label} className="flex flex-col">
                <span className="font-display text-3xl font-light text-[#e6cca0]">{n}</span>
                <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.25em] text-white/35">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-12 border-b border-white/[0.06]">
          <Tabs items={HUB_TABS} active={tab} onChange={setTab} />
        </div>

        {/* Panels */}
        <div className="mt-8">
          {tab === "feed" && (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="lg:col-span-3">
                <HubFeed feed={feed} loading={loading} />
              </div>
              <div className="flex flex-col gap-6 lg:col-span-2">
                <div className="glass-soft flex flex-col rounded-3xl p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-lg">⚡</span>
                    <div>
                      <p className="font-sans text-[13px] font-medium text-[#f4f1ea]">The Freelancer Room</p>
                      <p className="font-sans text-[10px] text-white/40">Where builders price with dignity.</p>
                    </div>
                  </div>
                  <p className="mt-4 font-sans text-[11px] font-light leading-relaxed text-white/50">
                    Skill exchange, rate transparency, and client trust — a room for independent
                    builders across Ethiopia.
                  </p>
                  <button
                    onClick={() => router.push("/community/freelancing")}
                    className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#c9a86a]/25 bg-[#c9a86a]/5 py-3 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/50"
                  >
                    Enter the room
                  </button>
                </div>
                <button
                  onClick={() => router.push("/freelancing/invoices")}
                  className="group flex items-start gap-3 rounded-2xl border border-[#c9a86a]/15 bg-[#c9a86a]/5 p-5 text-left transition hover:border-[#c9a86a]/40"
                >
                  <span className="mt-0.5 font-sans text-[11px] font-light leading-relaxed text-white/55">
                    <span className="font-semibold text-[#e6cca0]">Invoices.</span>{" "}
                    ETB-ready invoicing for your clients — one click, Telebirr & CBE.
                  </span>
                </button>
              </div>
            </div>
          )}
          {tab === "marketplace" && <HubMarketplace gigs={gigs} loading={loading} />}
          {tab === "directory" && <HubDirectory freelancers={freelancers} loading={loading} currentUid={user.uid} />}
          {tab === "mygigs" && <HubMyGigs />}
        </div>
      </main>
    </div>
  );
}
