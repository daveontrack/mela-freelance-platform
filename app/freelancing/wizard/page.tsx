"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, Trash2 } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { FREELANCE_CATEGORIES } from "@/types";
import type { GigPriceType } from "@/types";
import { cn } from "@/lib/utils";

const STEPS = ["Category", "Details", "Price", "Review"];

export default function WizardPage() {
  const router = useRouter();
  const { user, profile, initializing } = useAuth();
  const { createGig, upsertFreelancerProfile } = useFreelancing();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [category, setCategory] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [priceType, setPriceType] = useState<GigPriceType>("fixed");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<"ETB" | "USD">("ETB");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [goLive, setGoLive] = useState(true);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
  }, [initializing, user, router]);

  const canNext = useMemo(() => {
    if (step === 0) return Boolean(category);
    if (step === 1) return title.trim().length >= 4 && description.trim().length >= 20;
    if (step === 2) {
      if (priceType === "negotiable") return true;
      return Number(price) > 0;
    }
    return true;
  }, [step, category, title, description, priceType, price]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const addSkill = () => {
    const s = skillInput.trim();
    if (!s) return;
    if (skills.includes(s)) {
      setSkillInput("");
      return;
    }
    setSkills((prev) => [...prev, s]);
    setSkillInput("");
  };

  const removeSkill = (s: string) => setSkills((prev) => prev.filter((x) => x !== s));

  const submit = async () => {
    if (!category) return;
    setSubmitting(true);
    try {
      await createGig({
        title: title.trim(),
        description: description.trim(),
        category,
        skills,
        priceType,
        price: priceType === "negotiable" ? 0 : Number(price),
        currency,
        deliveryDays: deliveryDays ? Number(deliveryDays) : null,
        status: "active",
      });
      if (goLive) {
        await upsertFreelancerProfile({
          headline: description.trim().slice(0, 90),
          skills,
          categories: [category],
          onboardingComplete: true,
          availability: "available",
        });
      }
      toast({ title: "Gig live", description: "Your offer is now visible to the whole market." });
      router.push("/freelancing/mygigs");
    } catch (e) {
      toast({ title: "Couldn't publish", description: e instanceof Error ? e.message : "Try again." });
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/freelancing" />
      <main className="relative mx-auto max-w-2xl px-4 pb-24 sm:px-6">
        <div className="pt-10 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">
            New gig · step {step + 1} of 4
          </p>
          <h1 className="mt-3 font-display text-3xl font-light text-[#f4f1ea]">Create a gig</h1>
        </div>

        {/* Stepper */}
        <div className="mt-8 flex items-center justify-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[10px]",
                  i < step
                    ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#c9a86a]"
                    : i === step
                    ? "border-[#e6cca0] bg-[#c9a86a]/20 text-[#e6cca0]"
                    : "border-white/10 text-white/30"
                )}
              >
                {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn("hidden font-mono text-[9px] uppercase tracking-[0.2em] sm:inline", i === step ? "text-[#c9a86a]" : "text-white/30")}>
                {s}
              </span>
              {i < STEPS.length - 1 && <span className="h-px w-6 bg-white/10" />}
            </div>
          ))}
        </div>

        <div className="mt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
            >
              {/* Step 0: category */}
              {step === 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {FREELANCE_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCategory(c)}
                      className={cn(
                        "rounded-xl border px-3 py-3 text-left font-sans text-[12px] font-medium transition",
                        category === c
                          ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#e6cca0]"
                          : "border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}

              {/* Step 1: details */}
              {step === 1 && (
                <div className="flex flex-col gap-4">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Gig title — e.g. I will build a modern website for your business"
                    className="h-13 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 font-sans text-[14px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                  />
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={5}
                    placeholder="Describe what you'll deliver, what's included, and the experience you bring."
                    className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 font-sans text-[13px] leading-relaxed text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                  />
                  <div>
                    <label className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">
                      Skills
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {skills.map((s) => (
                        <span key={s} className="flex items-center gap-1.5 rounded-full border border-[#c9a86a]/30 bg-[#c9a86a]/10 px-3 py-1 font-mono text-[10px] text-[#c9a86a]">
                          {s}
                          <button onClick={() => removeSkill(s)} aria-label={`Remove ${s}`}>
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Add a skill and press Enter"
                        className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                      />
                      <button
                        onClick={addSkill}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c9a86a]/30 text-[#c9a86a] transition hover:bg-[#c9a86a]/10"
                        aria-label="Add skill"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: price */}
              {step === 2 && (
                <div className="flex flex-col gap-5">
                  <div className="grid grid-cols-3 gap-2">
                    {(["fixed", "hourly", "negotiable"] as GigPriceType[]).map((t) => (
                      <button
                        key={t}
                        onClick={() => setPriceType(t)}
                        className={cn(
                          "rounded-xl border py-3 font-mono text-[10px] uppercase tracking-[0.2em] transition",
                          priceType === t
                            ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#c9a86a]"
                            : "border-white/10 text-white/40 hover:border-white/25"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  {priceType !== "negotiable" && (
                    <div className="flex gap-3">
                      <input
                        type="number"
                        min="0"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder={priceType === "hourly" ? "Rate per hour" : "Total price"}
                        className="h-13 flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 font-sans text-[15px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                      />
                      <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
                        {(["ETB", "USD"] as const).map((c) => (
                          <button
                            key={c}
                            onClick={() => setCurrency(c)}
                            className={cn(
                              "rounded-lg px-4 font-mono text-[11px] transition",
                              currency === c ? "bg-[#c9a86a]/20 text-[#c9a86a]" : "text-white/40"
                            )}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">
                      Delivery time (days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={deliveryDays}
                      onChange={(e) => setDeliveryDays(e.target.value)}
                      placeholder="Optional"
                      className="mt-2 h-13 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 font-sans text-[14px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
                    />
                  </div>
                </div>
              )}

              {/* Step 3: review */}
              {step === 3 && category && (
                <div className="flex flex-col gap-5">
                  <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/5 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#c9a86a]">
                        {category}
                      </span>
                      <span className="font-sans text-[18px] font-semibold text-[#e6cca0]">
                        {priceType === "negotiable"
                          ? "Negotiable"
                          : `${currency === "ETB" ? "Br" : "$"}${Number(price).toLocaleString()}${priceType === "hourly" ? "/hr" : ""}`}
                      </span>
                    </div>
                    <h2 className="mt-4 font-display text-2xl font-light text-[#f4f1ea]">{title}</h2>
                    <p className="mt-3 font-sans text-[13px] font-light leading-relaxed text-white/55">
                      {description}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {skills.map((s) => (
                        <span key={s} className="rounded-md bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-white/55">
                          {s}
                        </span>
                      ))}
                    </div>
                    {deliveryDays && (
                      <p className="mt-4 font-sans text-[11px] text-white/40">
                        Delivery in <span className="text-[#e6cca0]">{deliveryDays} days</span>
                      </p>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#c9a86a]/20 bg-[#c9a86a]/5 px-5 py-4">
                    <input
                      type="checkbox"
                      checked={goLive}
                      onChange={(e) => setGoLive(e.target.checked)}
                      className="h-4 w-4 accent-[#c9a86a]"
                    />
                    <span className="flex items-center gap-2 font-sans text-[12px] text-white/70">
                      <Sparkles className="h-4 w-4 text-[#c9a86a]" />
                      Mark me as available on the market
                    </span>
                  </label>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Nav */}
        <div className="mt-10 flex items-center justify-between">
          <button
            onClick={() => (step === 0 ? router.push("/freelancing") : setStep(step - 1))}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-white/50 transition hover:border-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button
              onClick={() => canNext && setStep(step + 1)}
              disabled={!canNext}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-40"
              style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
              style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
            >
              {submitting ? <Spinner className="h-4 w-4 text-black" /> : "Publish gig"}
              {!submitting && <Check className="h-4 w-4" />}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
