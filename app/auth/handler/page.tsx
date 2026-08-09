"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";

/**
 * Handles the return trip from OAuth (or the local mock provider) and routes
 * the freshly-authenticated user into the ecosystem.
 */
export default function AuthHandlerPage() {
  return (
    <Suspense fallback={<HandlerFallback />}>
      <AuthHandlerInner />
    </Suspense>
  );
}

function HandlerFallback() {
  return <HandlerShell error={null} />;
}

function AuthHandlerInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, profile, initializing } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const routed = useRef(false);

  useEffect(() => {
    const reason = params.get("error") ?? params.get("code");
    if (reason) setError(`Sign in failed (${reason}). Please try again.`);
  }, [params]);

  useEffect(() => {
    if (routed.current || initializing) return;
    if (!user) {
      const t = setTimeout(() => router.replace("/"), 1200);
      return () => clearTimeout(t);
    }
    routed.current = true;
    if (profile && profile.username) router.replace("/dashboard");
    else if (profile) router.replace("/onboarding/username");
    else setError("Your identity hasn't finished loading. Try again.");
  }, [initializing, user, profile, router]);

  return <HandlerShell error={error} />;
}

function HandlerShell({ error }: { error: string | null }) {
  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-black px-6">
      <div
        className="absolute inset-0 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(201,168,106,0.20), transparent 68%)" }}
      />
      <div className="relative flex flex-col items-center gap-6 text-center">
        <div className="relative h-24 w-24 [transform-style:preserve-3d]">
          <div className="absolute inset-0 rounded-[20px] border border-[#c9a86a]/35" style={{ transform: "rotateX(55deg) rotateZ(45deg)" }} />
          <div className="absolute inset-3 rounded-[14px] border border-[#e6cca0]/30" style={{ transform: "rotateY(70deg) rotateZ(25deg)" }} />
          <div className="absolute inset-6 rounded-[12px] border border-white/15" style={{ transform: "rotateX(80deg) rotateY(40deg)" }} />
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.5em] text-[#c9a86a]/70">
            {error ? "Connection lost" : "Finishing sign in"}
          </p>
          <p className="mt-2 h-4 font-mono text-[12px] font-light tracking-[0.28em] text-white/45">
            {error ?? "[NET] Handshake established..."}
          </p>
        </div>
      </div>
    </div>
  );
}
