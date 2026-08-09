"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { isValidUsername } from "@/lib/utils";
import type { Availability, Currency } from "@/types";
import { cn } from "@/lib/utils";

const AVAILABILITY: Availability[] = ["available", "busy", "unavailable"];

export default function SettingsPage() {
  const router = useRouter();
  const { user, profile, initializing, refreshProfile, saveUsername, localMode } = useAuth();
  const { usernames, freelancerProfile, upsertFreelancerProfile } = useFreelancing();

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const [headline, setHeadline] = useState("");
  const [skills, setSkills] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [currency, setCurrency] = useState<Currency>("ETB");
  const [availability, setAvailability] = useState<Availability>("available");
  const [fpEnabled, setFpEnabled] = useState(false);

  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (initializing) return;
    if (!user) {
      router.replace("/");
      return;
    }
    if (profile) {
      setDisplayName(profile.displayName || "");
      setBio(profile.bio || "");
      setUsername(profile.username || "");
      setPhone(profile.phone || "");
    }
    if (freelancerProfile) {
      setHeadline(freelancerProfile.headline || "");
      setSkills(freelancerProfile.skills.join(", "));
      setHourlyRate(String(freelancerProfile.hourlyRate || ""));
      setCurrency(freelancerProfile.currency || "ETB");
      setAvailability(freelancerProfile.availability || "available");
      setFpEnabled(freelancerProfile.onboardingComplete);
    }
  }, [initializing, user, profile, freelancerProfile, router]);

  if (initializing || !user || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020203]">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const usernameTaken = (username.trim() ? usernames : []).some(
    (u) => u.toLowerCase() === username.trim().toLowerCase() && u.toLowerCase() !== profile.username.toLowerCase()
  );

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { upsertProfile } = await import("@/services/users");
      await upsertProfile(user.uid, {
        displayName: displayName.trim() || profile.username,
        bio: bio.trim(),
        phone: phone.trim(),
      });
      await refreshProfile();
      toast({ title: "Saved", description: "Your profile is up to date." });
    } catch (e) {
      toast({ title: "Couldn't save", description: e instanceof Error ? e.message : "Try again." });
    } finally {
      setSaving(false);
    }
  };

  const changeUsername = async () => {
    const value = username.trim().toLowerCase();
    if (!isValidUsername(value)) {
      toast({ title: "Invalid handle", description: "3–24 chars · letters, numbers, . and _." });
      return;
    }
    if (usernameTaken) {
      toast({ title: "Handle taken", description: "Try another one." });
      return;
    }
    setSaving(true);
    const ok = await saveUsername(value);
    setSaving(false);
    if (ok) toast({ title: "Handle updated", description: `You're now @${value}.` });
    else toast({ title: "Handle taken", description: "Try another one." });
  };

  const saveFreelancer = async () => {
    setSaving(true);
    try {
      await upsertFreelancerProfile({
        headline: headline.trim(),
        skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
        hourlyRate: Number(hourlyRate) || 0,
        currency,
        availability,
        onboardingComplete: fpEnabled,
      });
      toast({ title: fpEnabled ? "Freelancer profile live" : "Freelancer profile hidden", description: fpEnabled ? "You're in the directory." : "You can flip it back on anytime." });
    } catch (e) {
      toast({ title: "Couldn't save", description: e instanceof Error ? e.message : "Try again." });
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      const { deleteUser } = await import("@/services/users");
      const { signOut: doSignOut } = await import("@/services/auth");
      await deleteUser(user.uid);
      // The account is gone — a sign-out against a now-revoked session can
      // throw in Supabase modes. Never let that block the redirect.
      try {
        await doSignOut();
      } catch {
        /* session already dead */
      }
      window.location.href = "/";
    } catch (e) {
      toast({ title: "Couldn't delete", description: e instanceof Error ? e.message : "Try again." });
      setDeleting(false);
    }
  };

  const inputCls =
    "h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60";

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/profile" />
      <main className="relative mx-auto max-w-2xl px-4 pb-24 sm:px-6">
        <div className="pt-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.4em] text-[#c9a86a]/60">Settings</p>
          <h1 className="mt-3 font-display text-4xl font-light text-[#f4f1ea]">Your identity</h1>
        </div>

        {/* Identity */}
        <section className="mt-8 flex flex-col gap-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Handle</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, "").toLowerCase())}
              placeholder="username"
              className={cn(inputCls, "font-mono")}
            />
            <button
              onClick={changeUsername}
              disabled={saving || !username.trim()}
              className="shrink-0 rounded-xl border border-[#c9a86a]/30 bg-[#c9a86a]/10 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c9a86a] transition hover:border-[#c9a86a]/60 disabled:opacity-40"
            >
              Change
            </button>
          </div>
          {usernameTaken && (
            <p className="font-sans text-[11px] text-red-300/80">That handle is already taken.</p>
          )}
        </section>

        <section className="mt-8 flex flex-col gap-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Profile</p>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Display name" className={inputCls} />
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            placeholder="A short bio for the network"
            className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 font-sans text-[13px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
          />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (Telebirr / CBE)" className={inputCls} />
          <button
            onClick={saveProfile}
            disabled={saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-sans text-[12px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin text-black" /> : "Save profile"}
          </button>
        </section>

        {/* Freelancer */}
        <section className="mt-12 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Freelancer directory</p>
            <label className="flex cursor-pointer items-center gap-2">
              <span className={cn("font-mono text-[9px] uppercase tracking-widest", fpEnabled ? "text-emerald-300" : "text-white/30")}>
                {fpEnabled ? "Visible" : "Hidden"}
              </span>
              <button
                onClick={() => setFpEnabled((v) => !v)}
                className={cn("relative h-6 w-11 rounded-full border transition", fpEnabled ? "border-[#c9a86a]/60 bg-[#c9a86a]/20" : "border-white/15 bg-white/5")}
                aria-label="Toggle directory visibility"
              >
                <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-[#e6cca0] transition-all", fpEnabled ? "left-[22px]" : "left-0.5 bg-white/30")} />
              </button>
            </label>
          </div>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline — e.g. Full-stack dev for the Addis market" className={inputCls} />
          <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Skills, comma separated — e.g. React, Figma, SEO" className={inputCls} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input type="number" min="0" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} placeholder="Hourly rate" className={inputCls} />
            <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
              {(["ETB", "USD"] as Currency[]).map((c) => (
                <button key={c} onClick={() => setCurrency(c)} className={cn("flex-1 rounded-lg font-mono text-[11px] transition", currency === c ? "bg-[#c9a86a]/20 text-[#c9a86a]" : "text-white/40")}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {AVAILABILITY.map((a) => (
              <button
                key={a}
                onClick={() => setAvailability(a)}
                className={cn(
                  "rounded-xl border py-3 font-mono text-[10px] uppercase tracking-[0.2em] transition",
                  availability === a ? "border-[#c9a86a]/60 bg-[#c9a86a]/10 text-[#c9a86a]" : "border-white/10 text-white/40 hover:border-white/25"
                )}
              >
                {a}
              </button>
            ))}
          </div>
          <button
            onClick={saveFreelancer}
            disabled={saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-sans text-[12px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin text-black" /> : "Save freelancer profile"}
          </button>
        </section>

        {/* Danger zone */}
        <section className="mt-12 flex flex-col gap-3 rounded-3xl border border-red-400/15 bg-red-400/[0.03] p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-red-300/70">Danger zone</p>
          <p className="font-sans text-[12px] font-light text-white/45">
            This permanently removes your handle, gigs and conversations from the network.
          </p>
          <button
            onClick={deleteAccount}
            disabled={deleting}
            className="flex h-11 w-fit items-center gap-2 rounded-xl border border-red-400/30 px-5 font-sans text-[10px] font-semibold uppercase tracking-[0.25em] text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Delete my account
          </button>
        </section>

        {localMode && (
          <p className="mt-6 text-center font-mono text-[9px] tracking-[0.25em] text-white/25">
            LOCAL MODE · DATA LIVES IN THIS BROWSER
          </p>
        )}
      </main>
    </div>
  );
}
