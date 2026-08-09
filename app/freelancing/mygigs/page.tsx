"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, PauseCircle, PlayCircle, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { priceLabel } from "@/components/freelancing/gig-card";
import { cn, timeAgo } from "@/lib/utils";
import type { Gig } from "@/types";

const STATUS_STYLE: Record<string, string> = {
  active: "bg-emerald-400/10 text-emerald-300",
  paused: "bg-amber-400/10 text-amber-300",
  completed: "bg-white/5 text-white/40",
};

export default function MyGigsPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { myGigs, updateGigStatus, deleteGig, freelancerProfile, upsertFreelancerProfile, loading } = useFreelancing();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const handleDelete = async (g: Gig) => {
    if (confirmingId !== g.id) {
      setConfirmingId(g.id);
      return;
    }
    setConfirmingId(null);
    try {
      await deleteGig(g.id);
      toast({ title: "Gig deleted", description: "Removed from the market." });
    } catch (e) {
      toast({ title: "Couldn't delete", description: e instanceof Error ? e.message : "Try again." });
    }
  };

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
      <SimpleHeader backTo="/freelancing" />
      <main className="relative mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pt-10">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">Your gigs</p>
            <h1 className="mt-3 font-display text-4xl font-light text-[#f4f1ea]">Manage offers</h1>
          </div>
          <button
            onClick={() => router.push("/freelancing/wizard")}
            className="flex items-center gap-2 rounded-xl px-5 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            <Plus className="h-4 w-4" />
            New gig
          </button>
        </div>

        {!freelancerProfile?.onboardingComplete && (
          <div className="mt-8 flex flex-col items-start gap-4 rounded-2xl border border-[#c9a86a]/20 bg-[#c9a86a]/5 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-sans text-[13px] font-medium text-[#f4f1ea]">
                Complete your freelancer profile
              </p>
              <p className="mt-1 font-sans text-[11px] font-light text-white/45">
                Show up in the directory so clients can find you.
              </p>
            </div>
            <button
              onClick={async () => {
                await upsertFreelancerProfile({
                  headline: profile.bio || "Builder in the ecosystem",
                  skills: [],
                  availability: "available",
                  onboardingComplete: true,
                });
                toast({ title: "You're listed", description: "Your freelancer profile is now public." });
              }}
              className="shrink-0 rounded-xl border border-[#c9a86a]/30 bg-[#c9a86a]/10 px-5 py-2.5 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/60"
            >
              Enable directory
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3">
          {loading ? (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8" />
            </div>
          ) : myGigs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 py-20 text-center">
              <p className="font-sans text-[13px] text-white/40">You haven't listed a gig yet.</p>
              <button
                onClick={() => router.push("/freelancing/wizard")}
                className="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-[#c9a86a] hover:text-[#e6cca0]"
              >
                Create your first gig
              </button>
            </div>
          ) : (
            myGigs.map((g) => (
              <div key={g.id} className="group rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 transition hover:border-[#c9a86a]/30">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button onClick={() => router.push(`/freelancing/gigs/${g.id}`)} className="text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-sans text-[15px] font-medium text-[#f4f1ea] transition group-hover:text-[#e6cca0]">
                        {g.title}
                      </h3>
                      <span className={cn("rounded-full px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest", STATUS_STYLE[g.status])}>
                        {g.status}
                      </span>
                    </div>
                    <p className="mt-1 font-sans text-[11px] text-white/40">
                      {g.category} · {timeAgo(g.createdAt)}
                    </p>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-[15px] font-semibold text-[#e6cca0]">{priceLabel(g)}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-4">
                  {g.status === "active" && (
                    <button
                      onClick={async () => {
                        await updateGigStatus(g.id, "paused");
                        toast({ title: "Gig paused", description: "Hidden from the market." });
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-amber-400/40 hover:text-amber-300"
                    >
                      <PauseCircle className="h-3.5 w-3.5" />
                      Pause
                    </button>
                  )}
                  {g.status === "paused" && (
                    <button
                      onClick={async () => {
                        await updateGigStatus(g.id, "active");
                        toast({ title: "Gig reactivated", description: "Live again." });
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-emerald-400/40 hover:text-emerald-300"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Reactivate
                    </button>
                  )}
                  {g.status !== "completed" && (
                    <button
                      onClick={async () => {
                        await updateGigStatus(g.id, "completed");
                        toast({ title: "Gig completed", description: "Congrats — invoice the client." });
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-[#c9a86a]/40 hover:text-[#c9a86a]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete
                    </button>
                  )}
                  <button
                    onClick={() => router.push(`/freelancing/edit/${g.id}`)}
                    className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-white/50 transition hover:border-[#c9a86a]/40 hover:text-[#c9a86a]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(g)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest transition",
                      confirmingId === g.id
                        ? "border-red-400/50 bg-red-400/10 text-red-300"
                        : "border-white/10 text-white/50 hover:border-red-400/40 hover:text-red-300"
                    )}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {confirmingId === g.id ? "Confirm?" : "Delete"}
                  </button>
                  <button
                    onClick={() => router.push(`/freelancing/gigs/${g.id}`)}
                    className="ml-auto font-mono text-[9px] uppercase tracking-widest text-[#c9a86a]/70 hover:text-[#e6cca0]"
                  >
                    View →
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
