"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Pencil, Zap } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { SimpleHeader } from "@/components/layout/headers";
import { AmbientGlows } from "@/components/layout/effects";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import type { HubKey } from "@/types";
import { HUBS } from "@/types";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, initializing, refreshProfile, localMode } = useAuth();
  const { freelancerProfile, myGigs } = useFreelancing();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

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

  const avatar = user.photoURL ?? profile.avatar ?? `https://i.pravatar.cc/160?u=${profile.username}`;

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { uploadAvatar } = await import("@/services/users");
      await uploadAvatar(user.uid, file);
      await refreshProfile();
      toast({ title: "Avatar updated", description: "Your face is now part of the network." });
    } catch (err) {
      toast({ title: "Upload failed", description: err instanceof Error ? err.message : "Try a smaller image." });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="relative min-h-screen bg-[#020203] text-[var(--color-ink)]">
      <AmbientGlows />
      <SimpleHeader backTo="/dashboard" right={
        <button
          onClick={() => router.push("/settings")}
          className="inline-flex items-center gap-2 rounded-full glass-soft px-4 py-2 text-[11px] font-light uppercase tracking-[0.22em] text-[var(--color-bone)]/70 transition hover:text-[var(--color-ink)]"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
      } />
      <main className="relative mx-auto max-w-3xl px-4 pb-24 sm:px-6">
        {/* Hero card */}
        <div className="relative mt-10 overflow-hidden rounded-3xl border border-[#c9a86a]/20 bg-gradient-to-br from-[#c9a86a]/10 to-transparent p-8">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-30 blur-3xl" style={{ background: "radial-gradient(circle, #c9a86a, transparent 70%)" }} />
          <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:items-end sm:text-left">
            <div className="relative">
              <img src={avatar} alt={profile.username} className="h-28 w-28 rounded-full border-2 border-[#c9a86a]/40 object-cover" />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-[#c9a86a]/40 bg-[#0a090b] text-[#c9a86a] transition hover:bg-[#c9a86a]/10 disabled:opacity-50"
                aria-label="Change avatar"
              >
                {uploading ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onUpload} />
            </div>
            <div className="flex-1">
              <h1 className="font-display text-4xl font-light text-[#f4f1ea]">@{profile.username}</h1>
              <p className="mt-1 font-sans text-[13px] text-white/45">{profile.displayName || "MELA member"}</p>
              <p className="mt-3 max-w-md font-sans text-[13px] font-light leading-relaxed text-white/55">
                {profile.bio || "No bio yet — tell the network who you are."}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <span className="flex items-center gap-1.5 rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/10 px-3 py-1 font-mono text-[10px] text-[#c9a86a]">
                  <Zap className="h-3 w-3" />
                  {profile.score} mela
                </span>
                <span className="font-mono text-[9px] tracking-[0.2em] text-white/35">
                  Joined {formatDate(profile.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          {[
            [String(profile.followerCount), "followers"],
            [String(profile.followingCount), "following"],
            [String(myGigs.length), "gigs"],
          ].map(([n, label]) => (
            <div key={label} className="glass-soft rounded-2xl p-5 text-center">
              <p className="font-display text-2xl font-light text-[#e6cca0]">{n}</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.25em] text-white/35">{label}</p>
            </div>
          ))}
        </div>

        {/* Hubs */}
        <div className="mt-6">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Communities</p>
          <div className="flex flex-wrap gap-2">
            {(profile.hubs.length ? profile.hubs : ["freelancing"]).map((h) => {
              const info = HUBS[h as HubKey];
              return (
                <span key={h} className="rounded-full border border-[#c9a86a]/25 bg-[#c9a86a]/5 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#c9a86a]">
                  {info?.title ?? h}
                </span>
              );
            })}
          </div>
        </div>

        {/* Freelancer card */}
        <div className="mt-8 glass-soft rounded-3xl p-6">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/40">Freelancer profile</p>
            <span className={`rounded-full px-3 py-1 font-mono text-[9px] uppercase tracking-widest ${freelancerProfile?.onboardingComplete ? "bg-emerald-400/10 text-emerald-300" : "bg-white/5 text-white/40"}`}>
              {freelancerProfile?.onboardingComplete ? "Visible" : "Hidden"}
            </span>
          </div>
          {freelancerProfile?.onboardingComplete ? (
            <div className="mt-4">
              <p className="font-sans text-[14px] font-medium text-[#f4f1ea]">{freelancerProfile.headline || "Builder in the ecosystem"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {freelancerProfile.skills.map((s) => (
                  <span key={s} className="rounded-md bg-white/[0.04] px-2.5 py-1 font-mono text-[10px] text-white/55">{s}</span>
                ))}
              </div>
              <p className="mt-3 font-sans text-[12px] text-[#e6cca0]">
                {freelancerProfile.hourlyRate > 0 ? `${freelancerProfile.currency === "ETB" ? "Br" : "$"}${freelancerProfile.hourlyRate}/hr` : "Rates on request"} · {freelancerProfile.availability}
              </p>
            </div>
          ) : (
            <p className="mt-4 font-sans text-[12px] font-light text-white/40">
              Complete your freelancer profile in Settings to show up in the directory.
            </p>
          )}
        </div>

        {localMode && (
          <div className="mt-8 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-white/35">
              Local demo · sign in as demo@ogf4m.app
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
