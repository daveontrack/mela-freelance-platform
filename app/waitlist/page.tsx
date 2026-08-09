"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { GrainOverlay } from "@/components/layout/effects";
import { Footer } from "@/components/layout/footer";
import { toast } from "@/components/ui/toast";
import { getWaitlistLeadCount, submitWaitlistLead } from "@/services/users";
import { cn } from "@/lib/utils";

const PERKS = [
  "One sovereign handle across every community",
  "Early access to the freelance market",
  "Genesis badge on your profile",
  "Priority on the creator & trader hubs",
];

export default function WaitlistPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queued, setQueued] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getWaitlistLeadCount()
      .then((c) => {
        if (!cancelled) setQueued(c);
      })
      .catch(() => {
        /* count is decorative; keep the page usable */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast({ title: "Enter a valid email", description: "We'll use it to send your invite." });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitWaitlistLead(email);
      if (res.duplicate) {
        setError("This email is already on the list.");
        toast({ title: "Already on the list", description: "We'll be in touch — no need to join twice." });
        return;
      }
      setDone(true);
      setQueued((q) => (q ?? 0) + 1);
      toast({ title: "You're on the list", description: "Watch your inbox for the invite." });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong. Try again.";
      setError(message);
      toast({ title: "Couldn't join", description: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-[#020203] text-[var(--color-ink)]">
      <GrainOverlay />
      <header className="relative z-20 mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <Logo />
        <span className="font-mono text-[10px] uppercase tracking-[0.35em] text-[#c9a86a]/60">
          Early access · 04 / 2026
        </span>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-140px)] max-w-5xl items-center gap-12 px-6 pb-16 lg:grid-cols-2">
        <div>
          <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.55em] text-[#c9a86a]/60">
            Limited seats
          </p>
          <h1 className="font-display text-[clamp(2.6rem,5vw,4.5rem)] font-light leading-[0.98] text-[#f4f1ea]">
            The network is forming.
            <br />
            <span className="text-[#c9a86a]">Be early.</span>
          </h1>
          <p className="mt-5 max-w-md font-sans text-[14px] font-light leading-relaxed text-white/55">
            MELA is rolling out to a small circle first. Join the waitlist and we'll send            your invite the moment your handle is available.
          </p>
          <ul className="mt-8 flex flex-col gap-3">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-3 font-sans text-[13px] font-light text-white/65">
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#c9a86a]/40">
                  <Check className="h-3 w-3 text-[#c9a86a]" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-center">
          {done ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-soft w-full max-w-md rounded-3xl p-10 text-center"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#c9a86a]/40 bg-[#c9a86a]/10">
                <Check className="h-7 w-7 text-[#c9a86a]" />
              </div>
              <h2 className="mt-6 font-display text-2xl font-light text-[#f4f1ea]">You're on the list</h2>
              <p className="mt-3 font-sans text-[13px] font-light leading-relaxed text-white/50">
                Watch your inbox. Your invite is on its way to{" "}
                <span className="text-[#c9a86a]">{email}</span>.
              </p>
              <p className="mt-6 font-mono text-[10px] tracking-[0.3em] text-white/30">
                EST. SEAT #{String((queued ?? 0) + 1).padStart(6, "0")}
              </p>
            </motion.div>
          ) : (
            <div className="glass-soft w-full max-w-md rounded-3xl p-8">
              <h2 className="font-display text-2xl font-light text-[#f4f1ea]">Join the waitlist</h2>
              <p className="mt-2 font-sans text-[13px] font-light text-white/45">
                Reserve your place in the ecosystem.
              </p>
              <input
                autoFocus
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                placeholder="you@future.com"
                className={cn(
                  "mt-6 h-12 w-full rounded-xl border bg-white/[0.03] px-4 font-sans text-[14px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60",
                  error ? "border-red-400/50" : "border-white/10"
                )}
              />
              {error && (
                <p className="mt-2 font-sans text-[11px] text-red-300/90">{error}</p>
              )}
              <button
                onClick={submit}
                disabled={submitting}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl font-sans text-[12px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
                style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin text-black" /> : "Join the waitlist"}
              </button>
              <p className="mt-4 text-center font-sans text-[10px] font-light text-white/30">
                Free forever. No spam. Unsubscribe anytime.
              </p>
            </div>
          )}
        </div>
      </main>

      <Footer
        className="max-w-5xl"
        right={
          <p className="font-mono text-[10px] tracking-[0.3em] text-white/25">
            {queued === null ? "—" : queued.toLocaleString()} QUEUED
          </p>
        }
      />
    </div>
  );
}
