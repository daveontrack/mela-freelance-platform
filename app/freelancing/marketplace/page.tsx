"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing, useMessaging } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { GigCard } from "@/components/freelancing/gig-card";
import { formatMoney } from "@/lib/utils";
import { FREELANCE_CATEGORIES } from "@/types";
import { cn } from "@/lib/utils";

export default function MarketplacePage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { gigs, freelancers, loading } = useFreelancing();
  const { openConversationWith } = useMessaging();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
  }, [initializing, user, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return gigs.filter((g) => {
      if (category !== "All" && g.category !== category) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.ownerUsername.toLowerCase().includes(q) ||
        g.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [gigs, query, category]);

  const filteredFreelancers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return freelancers;
    return freelancers.filter(
      (f) =>
        f.username.toLowerCase().includes(q) ||
        f.displayName.toLowerCase().includes(q) ||
        f.headline.toLowerCase().includes(q) ||
        f.skills.some((s) => s.toLowerCase().includes(q))
    );
  }, [freelancers, query]);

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
      <SimpleHeader backTo="/freelancing" />
      <main className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="pt-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">
            Marketplace
          </p>
          <h1 className="mt-3 font-display text-4xl font-light text-[#f4f1ea]">
            Find work, or find the right person
          </h1>
        </div>

        {/* Search + filters */}
        <div className="sticky top-[64px] z-20 mt-8 flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-[#0a090b]/90 p-3 backdrop-blur-xl lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gigs, skills, freelancers..."
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-white/30" />
            {["All", ...FREELANCE_CATEGORIES.slice(0, 12)].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition",
                  category === c
                    ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#c9a86a]"
                    : "border-white/10 text-white/40 hover:border-white/25"
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Gigs */}
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-sans text-[13px] font-medium text-[#f4f1ea]">
              {category === "All" ? "Live gigs" : category}
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </span>
          </div>
          {loading ? (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
              <p className="font-sans text-[13px] text-white/40">Nothing matches that search.</p>
              <button
                onClick={() => {
                  setQuery("");
                  setCategory("All");
                }}
                className="mt-3 font-mono text-[10px] uppercase tracking-[0.25em] text-[#c9a86a] hover:text-[#e6cca0]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((gig) => (
                <GigCard key={gig.id} gig={gig} />
              ))}
            </div>
          )}
        </div>

        {/* Freelancer directory */}
        {filteredFreelancers.length > 0 && (
          <div className="mt-16">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-sans text-[13px] font-medium text-[#f4f1ea]">Freelancers</h2>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">
                {filteredFreelancers.length} available
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredFreelancers.map((f) => (
                <div key={f.uid} className="flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-lg">
                      {f.avatar ?? f.displayName.charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-sans text-[13px] font-medium text-[#f4f1ea]">
                        @{f.username}
                      </p>
                      <p className="truncate font-sans text-[11px] text-white/40">{f.headline}</p>
                    </div>
                  </div>
                  <p className="mt-4 flex items-center gap-2 font-sans text-[13px] text-[#e6cca0]">
                    {f.hourlyRate > 0 ? `${formatMoney(f.hourlyRate, f.currency)}/hr` : "Rates on request"}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
                        f.availability === "available"
                          ? "bg-emerald-400/10 text-emerald-300"
                          : f.availability === "busy"
                          ? "bg-amber-400/10 text-amber-300"
                          : "bg-white/5 text-white/40"
                      )}
                    >
                      {f.availability}
                    </span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {f.skills.slice(0, 4).map((s) => (
                      <span key={s} className="rounded-md bg-white/[0.04] px-2 py-1 font-mono text-[9px] text-white/50">
                        {s}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        await openConversationWith(f.uid);
                        router.push("/chat");
                      } catch (e) {
                        router.push("/chat");
                      }
                    }}
                    className="mt-5 rounded-xl border border-[#c9a86a]/25 bg-[#c9a86a]/5 py-2.5 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/50"
                  >
                    Message
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
