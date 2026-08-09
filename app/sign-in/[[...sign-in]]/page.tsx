import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { Logo } from "@/components/layout/logo";
import { isClerkMode } from "@/lib/adapters";

export default function SignInPage() {
  if (!isClerkMode()) {
    return (
      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center gap-8 overflow-hidden bg-black px-6">
        <div
          className="absolute inset-0 blur-3xl"
          style={{ background: "radial-gradient(circle at 50% 30%, rgba(201,168,106,0.18), transparent 65%)" }}
        />
        <div className="relative flex flex-col items-center gap-6 text-center">
          <Logo to="/" />
          <h1 className="font-display text-3xl font-light text-[#f4f1ea]">Local demo mode</h1>
          <p className="max-w-sm font-sans text-[12px] font-light leading-relaxed text-white/45">
            Clerk authentication isn't configured in this environment. Use the demo sign-in on
            the homepage instead.
          </p>
          <Link
            href="/"
            className="rounded-xl px-6 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            Go to homepage
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-black px-6 py-10">
      <div
        className="absolute inset-0 blur-3xl"
        style={{ background: "radial-gradient(circle at 50% 30%, rgba(201,168,106,0.18), transparent 65%)" }}
      />
      <div className="relative flex w-full max-w-md flex-col items-center gap-6">
        <Logo to="/" />
        <div className="text-center">
          <h1 className="font-display text-3xl font-light text-[#f4f1ea]">One identity.</h1>
          <p className="mt-2 font-sans text-[12px] font-light text-white/45">
            Sign in with your account and carry your handle across every community.
          </p>
        </div>
        <SignIn
          appearance={{ elements: { card: { background: "transparent", boxShadow: "none", border: "none" } } }}
          fallbackRedirectUrl="/dashboard"
          signUpUrl="/sign-up"
        />
        <p className="font-mono text-[10px] tracking-[0.3em] text-white/30">MELA · ONE IDENTITY · EVERY COMMUNITY</p>
      </div>
    </div>
  );
}
