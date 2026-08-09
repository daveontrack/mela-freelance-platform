"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { GigCard } from "@/components/freelancing/gig-card";
import { cn } from "@/lib/utils";
import { FREELANCE_CATEGORIES } from "@/types";
import type { Gig } from "@/types";

export function HubMarketplace({ gigs, loading }: { gigs: Gig[]; loading: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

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

  return (
    <div>
      {/* Search + filters */}
      <div className="sticky top-[64px] z-20 flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-[#0a090b]/90 p-3 backdrop-blur-xl lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gigs, skills..."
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
      <div className="mt-6">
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
    </div>
  );
}
