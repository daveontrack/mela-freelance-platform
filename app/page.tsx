"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { BootScreen } from "@/components/layout/boot-screen";
import { GrainOverlay, GridFloor } from "@/components/layout/effects";
import { HeroSphere } from "@/components/layout/sphere";
import { Logo } from "@/components/layout/logo";
import { toast } from "@/components/ui/toast";
import { Footer } from "@/components/layout/footer";
import { isClerkMode } from "@/lib/adapters";

const BOOT_KEY = "ogf4m:booted";

const AVATARS = [
  "https://i.pravatar.cc/64?img=12",
  "https://i.pravatar.cc/64?img=32",
  "https://i.pravatar.cc/64?img=45",
  "https://i.pravatar.cc/64?img=52",
  "https://i.pravatar.cc/64?img=68",
];

function GoogleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.86 11.86 0 0 0 0 12c0 1.94.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export default function Page() {
  const router = useRouter();
  const { user, profile, initializing, signInWithGoogle, signOut } = useAuth();
  const [booted, setBooted] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(BOOT_KEY) === "1") setBooted(true);
  }, []);

  const finishBoot = () => {
    sessionStorage.setItem(BOOT_KEY, "1");
    setBooted(true);
  };

  // Existing signed-in user → route into the ecosystem.
  useEffect(() => {
    if (!booted || initializing || !user) return;
    if (profile && profile.username) router.replace("/dashboard");
    else if (profile && !profile.username) router.replace("/onboarding/username");
  }, [booted, initializing, user, profile, router]);

  const handleGoogle = async () => {
    if (signingIn) return;
    if (isClerkMode()) {
      router.push("/sign-in");
      return;
    }
    setSigningIn(true);
    try {
      await signInWithGoogle();
      router.push("/auth/handler");
    } catch (err) {
      toast({ title: "Sign in failed", description: err instanceof Error ? err.message : "Something went wrong." });
      setSigningIn(false);
    }
  };

  if (!booted) {
    return (
      <AnimatePresence mode="wait">
        <BootScreen key="boot" onComplete={finishBoot} />
      </AnimatePresence>
    );
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-[#020203] text-[var(--color-ink)]">
      <GrainOverlay />
      <GridFloor />
      <HeroSphere />

      {/* Top bar */}
      <header className="relative z-20 mx-auto flex max-w-[1200px] items-center justify-between px-6 py-6 lg:px-10">
        <Logo to={user ? "/dashboard" : "/"} />
        <a
          href="#login"
          className="inline-flex items-center gap-2 rounded-full border border-[#c9a86a]/30 px-5 py-2 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c9a86a] transition hover:border-[#c9a86a]/70 hover:bg-[#c9a86a]/10"
        >
          Sign in
        </a>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-140px)] max-w-[1200px] items-center gap-12 px-6 pb-16 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:px-10">
        {/* Left — hero */}
        <div className="flex flex-col gap-8">
          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.55em] text-[#c9a86a]/60">
              One identity. Every community.
            </p>
            <h1 className="max-w-[14ch] font-display text-[clamp(3rem,7vw,6.5rem)] font-light leading-[0.95] tracking-tight text-[#f4f1ea]">
              One identity.
              <br />
              <span className="text-[#c9a86a]">Every community.</span>
            </h1>
          </div>

          <p className="max-w-md font-sans text-[14px] font-light leading-relaxed text-white/55">
            MELA is the ecosystem that holds all your communities. Trade, connect, and grow.
            A single sovereign handle that travels with you across markets, creators, traders
            and builders.
          </p>

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-3">
                {AVATARS.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    className="h-9 w-9 rounded-full border-2 border-[#020203] object-cover"
                  />
                ))}
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#020203] bg-white/10 text-[10px] font-medium text-white/70">
                  +
                </div>
              </div>
              <p className="font-sans text-[13px] font-light text-white/50">
                Trusted by <span className="text-[#e6cca0]">12k+</span> humans building a
                brighter future.
              </p>
            </div>
            <a
              href="#login"
              className="w-fit rounded-full px-6 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black"
              style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
            >
              Get started
            </a>
          </div>
        </div>

        {/* Right — sign-in */}
        <div id="login" className="relative flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="glass-soft w-full max-w-md rounded-3xl p-8"
          >
            <h2 className="font-display text-2xl font-light text-[#f4f1ea]">Get started</h2>
            <p className="mt-2 font-sans text-[13px] font-light leading-relaxed text-white/50">
              Join the ecosystem. Your one handle for all of it.
            </p>

            <div className="mt-8 flex flex-col gap-4">
              <button
                onClick={handleGoogle}
                disabled={signingIn}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] font-sans text-[14px] font-medium text-[#f4f1ea] transition hover:border-white/25 hover:bg-white/[0.06] disabled:opacity-50"
              >
                {signingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                Continue with Google
              </button>

              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-white/10" />
                <span className="font-sans text-[10px] uppercase tracking-[0.3em] text-white/35">or</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <div className="relative">
                <input
                  type="tel"
                  value="+1"
                  disabled
                  placeholder="Phone number"
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 pr-24 font-sans text-[14px] text-[#f4f1ea] placeholder:text-white/30"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#c9a86a]/70">
                  Soon
                </span>
              </div>
            </div>

            <p className="mt-8 font-sans text-[11px] font-light leading-relaxed text-white/40">
              By joining you agree to the{" "}
              <a href="#" className="text-[#c9a86a] underline underline-offset-2">Terms</a> and{" "}
              <a href="#" className="text-[#c9a86a] underline underline-offset-2">Privacy Policy</a>.
            </p>

            {user && profile && (
              <div className="mt-6 flex items-center justify-between rounded-2xl border border-[#c9a86a]/15 bg-[#c9a86a]/5 px-4 py-3">
                <div className="flex items-center gap-3">
                  <img
                    src={user.photoURL ?? AVATARS[0]}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                  <div className="flex flex-col">
                    <span className="font-sans text-[12px] font-medium text-[#f4f1ea]">
                      Logging in as @{profile.username}
                    </span>
                    <span className="font-sans text-[10px] text-white/40">{user.email}</span>
                  </div>
                </div>
                <button
                  onClick={signOut}
                  className="font-sans text-[10px] uppercase tracking-widest text-[#c9a86a]/70 hover:text-[#c9a86a]"
                >
                  Switch
                </button>
              </div>
            )}
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
