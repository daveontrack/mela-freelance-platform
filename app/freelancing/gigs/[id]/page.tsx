"use client";

import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Clock, MessageSquare, Send } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing, useMessaging } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { priceLabel } from "@/components/freelancing/gig-card";
import { formatDate } from "@/lib/utils";

export default function GigDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { gigs, myGigs, updateGigStatus } = useFreelancing();
  const { openConversationWith } = useMessaging();

  const gig = useMemo(
    () => [...gigs, ...myGigs].find((g) => g.id === params.id),
    [gigs, myGigs, params.id]
  );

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

  if (!gig) {
    return (
      <div className="relative min-h-screen bg-[#020203]">
        <AmbientGlows />
        <SimpleHeader backTo="/freelancing" />
        <main className="relative mx-auto max-w-2xl px-4 py-24 text-center">
          <h1 className="font-display text-3xl font-light text-[#f4f1ea]">Gig not found</h1>
          <button
            onClick={() => router.push("/freelancing/marketplace")}
            className="mt-6 font-mono text-[10px] uppercase tracking-[0.25em] text-[#c9a86a] hover:text-[#e6cca0]"
          >
            Back to marketplace
          </button>
        </main>
      </div>
    );
  }

  const isOwner = gig.ownerUid === user.uid;

  const message = async () => {
    try {
      await openConversationWith(gig.ownerUid);
      router.push("/chat");
    } catch {
      router.push("/chat");
    }
  };

  const toggleStatus = async () => {
    await updateGigStatus(gig.id, gig.status === "active" ? "paused" : "active");
    toast({
      title: gig.status === "active" ? "Gig paused" : "Gig reactivated",
      description: gig.status === "active" ? "Clients can no longer see it." : "Your gig is live again.",
    });
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/freelancing/marketplace" />
      <main className="relative mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <button
          onClick={() => router.back()}
          className="mt-8 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-white/40 transition hover:text-[#c9a86a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Main */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/5 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#c9a86a]">
                {gig.category}
              </span>
              <span
                className={`rounded-full px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] ${
                  gig.status === "active" ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-white/40"
                }`}
              >
                {gig.status}
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-light leading-tight text-[#f4f1ea]">
              {gig.title}
            </h1>
            <p className="mt-5 whitespace-pre-wrap font-sans text-[14px] font-light leading-relaxed text-white/55">
              {gig.description}
            </p>

            <div className="mt-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Skills</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {gig.skills.map((s) => (
                  <span key={s} className="rounded-lg bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-white/60">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="flex flex-col gap-5">
            <div className="glass-soft rounded-3xl p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Price</p>
              <p className="mt-2 font-display text-3xl font-light text-[#e6cca0]">{priceLabel(gig)}</p>
              <div className="mt-5 flex items-center gap-2 font-sans text-[11px] text-white/45">
                <Clock className="h-3.5 w-3.5" />
                {gig.deliveryDays ? `Delivery in ${gig.deliveryDays} days` : "Flexible delivery"}
              </div>
              <div className="mt-2 flex items-center gap-2 font-sans text-[11px] text-white/45">
                <BadgeCheck className="h-3.5 w-3.5 text-[#c9a86a]" />
                Protected payment via escrow
              </div>

              {isOwner ? (
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    onClick={toggleStatus}
                    className="rounded-xl border border-[#c9a86a]/30 bg-[#c9a86a]/10 py-3 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/60"
                  >
                    {gig.status === "active" ? "Pause gig" : "Reactivate"}
                  </button>
                  <button
                    onClick={async () => {
                      await updateGigStatus(gig.id, "completed");
                      toast({ title: "Gig completed", description: "Nice work. Add it to your story." });
                    }}
                    className="rounded-xl border border-white/10 py-3 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50 transition hover:border-white/25"
                  >
                    Mark completed
                  </button>
                </div>
              ) : (
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    onClick={message}
                    className="flex items-center justify-center gap-2 rounded-xl py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110"
                    style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message owner
                  </button>
                  <button
                    onClick={() =>
                      toast({ title: "Hire request sent", description: `@${gig.ownerUsername} will get back to you.` })
                    }
                    className="flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60 transition hover:border-[#c9a86a]/40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Request to hire
                  </button>
                </div>
              )}
            </div>

            <div className="glass-soft flex items-center gap-4 rounded-3xl p-5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/10 text-xl">
                {gig.ownerAvatar ?? "👤"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-sans text-[13px] font-medium text-[#f4f1ea]">{gig.ownerDisplayName}</p>
                <p className="font-sans text-[11px] text-white/40">@{gig.ownerUsername}</p>
                <p className="mt-1 font-mono text-[9px] tracking-[0.2em] text-white/25">
                  Listed {formatDate(gig.createdAt)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
