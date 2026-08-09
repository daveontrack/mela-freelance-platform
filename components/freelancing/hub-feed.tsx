"use client";

import { LineChart } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { timeAgo } from "@/lib/utils";
import type { FeedEvent } from "@/types";

function FeedRow({ event }: { event: FeedEvent }) {
  const isGig = event.type === "gig_posted";
  return (
    <div className="flex items-start gap-3 rounded-xl px-3 py-3 transition hover:bg-white/[0.03]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-base">
        {event.actorAvatar ?? (isGig ? "💼" : "👋")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-sans text-[12px] leading-relaxed text-white/60">
          <span className="font-medium text-[#f4f1ea]">@{event.actorUsername}</span>{" "}
          {isGig ? (
            <>
              posted a gig — <span className="text-[#c9a86a]">{event.payload.gigTitle}</span>
            </>
          ) : (
            "joined the hub"
          )}
        </p>
        <p className="mt-0.5 font-mono text-[9px] tracking-[0.2em] text-white/25">{timeAgo(event.createdAt)}</p>
      </div>
    </div>
  );
}

export function HubFeed({ feed, loading }: { feed: FeedEvent[]; loading: boolean }) {
  return (
    <div className="glass-soft rounded-3xl p-6">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/45">Live activity</p>
        <LineChart className="h-4 w-4 text-[#c9a86a]/60" />
      </div>
      <div className="mt-5 flex flex-col divide-y divide-white/[0.04]">
        {loading ? (
          <div className="flex justify-center py-10">
            <Spinner className="h-6 w-6" />
          </div>
        ) : feed.length === 0 ? (
          <p className="py-10 text-center font-sans text-[12px] text-white/30">
            The hub is quiet. Be the first to make a move.
          </p>
        ) : (
          feed.slice(0, 12).map((e) => <FeedRow key={e.id} event={e} />)
        )}
      </div>
    </div>
  );
}
