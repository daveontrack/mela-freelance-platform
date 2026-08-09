"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Search } from "lucide-react";
import { Segmented } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";
import { useMessaging } from "@/hooks/use-ecosystem";
import { formatMoney, cn } from "@/lib/utils";
import type { Availability, FreelancerProfile } from "@/types";

const AVAILABILITY_FILTERS = ["all", "available", "busy", "unavailable"] as const;

const AVAILABILITY_STYLE: Record<Availability, string> = {
  available: "bg-emerald-400/10 text-emerald-300",
  busy: "bg-amber-400/10 text-amber-300",
  unavailable: "bg-white/5 text-white/40",
};

export function HubDirectory({ freelancers, loading, currentUid }: { freelancers: FreelancerProfile[]; loading: boolean; currentUid?: string }) {
  const router = useRouter();
  const { openConversationWith } = useMessaging();
  const [filter, setFilter] = useState<(typeof AVAILABILITY_FILTERS)[number]>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return freelancers.filter((f) => {
      if (filter !== "all" && f.availability !== filter) return false;
      if (!q) return true;
      return (
        f.username.toLowerCase().includes(q) ||
        f.displayName.toLowerCase().includes(q) ||
        f.headline.toLowerCase().includes(q) ||
        f.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [freelancers, filter, query]);

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a freelancer..."
            className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Segmented
            value={filter}
            onChange={(v) => setFilter(v as (typeof AVAILABILITY_FILTERS)[number])}
            options={AVAILABILITY_FILTERS.map((a) => ({ value: a, label: a }))}
          />
          <button
            onClick={() => router.push("/settings")}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#c9a86a]/30 bg-[#c9a86a]/5 px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#c9a86a] transition hover:border-[#c9a86a]/60"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit profile
          </button>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-sans text-[13px] font-medium text-[#f4f1ea]">Freelancers</h2>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/35">
            {filtered.length} available
          </span>
        </div>
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner className="h-8 w-8" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
            <p className="font-sans text-[13px] text-white/40">No freelancers match that filter.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((f) => (
              <div key={f.uid} className="flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 transition hover:border-[#c9a86a]/30">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-lg">
                    {f.avatar ?? f.displayName.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-sans text-[13px] font-medium text-[#f4f1ea]">
                      @{f.username}
                      {f.uid === currentUid && <span className="ml-1.5 font-mono text-[9px] uppercase tracking-widest text-[#c9a86a]">you</span>}
                    </p>
                    <p className="truncate font-sans text-[11px] text-white/40">{f.headline}</p>
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-2 font-sans text-[13px] text-[#e6cca0]">
                  {f.hourlyRate > 0 ? `${formatMoney(f.hourlyRate, f.currency)}/hr` : "Rates on request"}
                  <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest", AVAILABILITY_STYLE[f.availability])}>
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
                    } catch {
                      /* fall through to chat */
                    }
                    router.push("/chat");
                  }}
                  className="mt-5 rounded-xl border border-[#c9a86a]/25 bg-[#c9a86a]/5 py-2.5 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/50"
                >
                  Message
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
