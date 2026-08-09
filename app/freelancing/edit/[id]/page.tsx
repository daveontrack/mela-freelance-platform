"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { FREELANCE_CATEGORIES } from "@/types";
import type { Currency, GigPriceType, GigStatus } from "@/types";
import { cn } from "@/lib/utils";

export default function EditGigPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { user, profile, initializing } = useAuth();
  const { myGigs, loading, updateGig } = useFreelancing();

  const gig = useMemo(() => myGigs.find((g) => g.id === params.id), [myGigs, params.id]);

  const [category, setCategory] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [priceType, setPriceType] = useState<GigPriceType>("fixed");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<Currency>("ETB");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [status, setStatus] = useState<GigStatus>("active");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
  }, [initializing, user, router]);

  useEffect(() => {
    if (!gig) return;
    setCategory(gig.category);
    setTitle(gig.title);
    setDescription(gig.description);
    setSkills(gig.skills);
    setPriceType(gig.priceType);
    setPrice(gig.price > 0 ? String(gig.price) : "");
    setCurrency(gig.currency);
    setDeliveryDays(gig.deliveryDays ? String(gig.deliveryDays) : "");
    setStatus(gig.status);
  }, [gig]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!loading && !gig) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 bg-[#020203]">
        <p className="font-sans text-[14px] text-white/50">That gig doesn't exist or isn't yours.</p>
        <button
          onClick={() => router.push("/freelancing/mygigs")}
          className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#c9a86a] hover:text-[#e6cca0]"
        >
          Back to my gigs
        </button>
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

  const canSave = Boolean(gig) && title.trim().length >= 4 && description.trim().length >= 20;

  const submit = async () => {
    if (!gig || !canSave) return;
    setSubmitting(true);
    try {
      await updateGig(gig.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        skills,
        priceType,
        price: priceType === "negotiable" ? 0 : Number(price) || 0,
        currency,
        deliveryDays: deliveryDays ? Number(deliveryDays) : null,
        status,
      });
      toast({ title: "Gig updated", description: "Your changes are live." });
      router.push("/freelancing/mygigs");
    } catch (e) {
      toast({ title: "Couldn't save", description: e instanceof Error ? e.message : "Try again." });
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 font-sans text-[14px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60";

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/freelancing/mygigs" />
      <main className="relative mx-auto max-w-2xl px-4 pb-24 sm:px-6">
        <div className="pt-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">Edit gig</p>
          <h1 className="mt-3 font-display text-3xl font-light text-[#f4f1ea]">Update your offer</h1>
        </div>

        <div className="mt-8 flex flex-col gap-5">
          <div>
            <label className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Category</label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FREELANCE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-left font-sans text-[12px] font-medium transition",
                    category === c
                      ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#e6cca0]"
                      : "border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Gig title — e.g. I will build a modern website for your business" className={inputCls} />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="Describe what you'll deliver, what's included, and the experience you bring."
            className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 font-sans text-[13px] leading-relaxed text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
          />

          <div>
            <label className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Skills</label>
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
              <button onClick={addSkill} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c9a86a]/30 text-[#c9a86a] transition hover:bg-[#c9a86a]/10" aria-label="Add skill">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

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

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex gap-3">
              <input
                type="number"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                disabled={priceType === "negotiable"}
                placeholder={priceType === "hourly" ? "Rate per hour" : "Total price"}
                className={cn(inputCls, "flex-1 disabled:opacity-40")}
              />
              <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
                {(["ETB", "USD"] as Currency[]).map((c) => (
                  <button key={c} onClick={() => setCurrency(c)} className={cn("rounded-lg px-3 font-mono text-[11px] transition", currency === c ? "bg-[#c9a86a]/20 text-[#c9a86a]" : "text-white/40")}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <input type="number" min="1" value={deliveryDays} onChange={(e) => setDeliveryDays(e.target.value)} placeholder="Delivery in days" className={inputCls} />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Status</span>
            <div className="flex gap-2">
              {(["active", "paused", "completed"] as GigStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest transition",
                    status === s
                      ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#c9a86a]"
                      : "border-white/10 text-white/40 hover:border-white/25"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex items-center justify-between">
          <button
            onClick={() => router.push("/freelancing/mygigs")}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-white/50 transition hover:border-white/25"
          >
            <ArrowLeft className="h-4 w-4" />
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={submitting || !canSave}
            className="inline-flex items-center gap-2 rounded-xl px-6 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-40"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            {submitting ? <Spinner className="h-4 w-4 text-black" /> : "Save changes"}
            {!submitting && <Check className="h-4 w-4" />}
          </button>
        </div>
      </main>
    </div>
  );
}
