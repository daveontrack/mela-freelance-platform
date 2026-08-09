"use client";

import Link from "next/link";
import { Clock } from "lucide-react";
import type { Gig } from "@/types";
import { formatMoney, timeAgo } from "@/lib/utils";

export function priceLabel(gig: Gig): string {
  if (gig.priceType === "negotiable" || gig.price <= 0) return "Negotiable";
  const label = formatMoney(gig.price, gig.currency);
  if (gig.priceType === "hourly") return `${label}/hr`;
  return label;
}

export function GigCard({ gig, href = `/freelancing/gigs/${gig.id}` }: { gig: Gig; href?: string }) {
  return (
    <Link
      href={href}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 transition hover:border-[#c9a86a]/35 hover:bg-white/[0.035]"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#c9a86a]/40 to-transparent opacity-0 transition group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg">
            {gig.ownerAvatar ?? "💼"}
          </span>
          <div>
            <p className="font-sans text-[12px] font-medium text-[#f4f1ea]">@{gig.ownerUsername}</p>
            <p className="font-sans text-[10px] text-white/40">{timeAgo(gig.createdAt)}</p>
          </div>
        </div>
        <span className="rounded-full border border-[#c9a86a]/20 bg-[#c9a86a]/5 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.15em] text-[#c9a86a]/80">
          {gig.category}
        </span>
      </div>

      <h3 className="mt-4 font-sans text-[15px] font-medium leading-snug text-[#f4f1ea] transition group-hover:text-[#e6cca0]">
        {gig.title}
      </h3>
      <p className="mt-2 line-clamp-2 flex-1 font-sans text-[12px] font-light leading-relaxed text-white/45">
        {gig.description}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {gig.skills.slice(0, 3).map((s) => (
          <span key={s} className="rounded-md bg-white/[0.04] px-2 py-1 font-mono text-[9px] text-white/50">
            {s}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-4">
        <span className="font-sans text-[15px] font-semibold text-[#e6cca0]">{priceLabel(gig)}</span>
        {gig.deliveryDays ? (
          <span className="flex items-center gap-1.5 font-sans text-[10px] text-white/40">
            <Clock className="h-3 w-3" />
            {gig.deliveryDays} day{gig.deliveryDays > 1 ? "s" : ""}
          </span>
        ) : (
          <span className="font-sans text-[10px] text-white/30">Flexible</span>
        )}
      </div>
    </Link>
  );
}
