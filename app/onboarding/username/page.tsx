"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/providers/auth-provider";
import { useFreelancing } from "@/hooks/use-ecosystem";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { isValidUsername } from "@/lib/utils";

export default function OnboardingUsernamePage() {
  const router = useRouter();
  const { user, profile, initializing, saveUsername } = useAuth();
  const { usernames } = useFreelancing();
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [taken, setTaken] = useState(false);

  useEffect(() => {
    if (initializing) return;
    if (!user) router.replace("/");
    else if (profile && profile.username) router.replace("/dashboard");
  }, [initializing, user, profile, router]);

  const onChange = (v: string) => {
    setValue(v.replace(/\s+/g, "").toLowerCase());
    if (taken) setTaken(false);
  };

  const handleSave = async () => {
    if (!value) {
      toast({ title: "Pick a handle", description: "Your handle is how the network finds you." });
      return;
    }
    if (!isValidUsername(value)) {
      toast({ title: "Invalid handle", description: "3–24 characters. Letters, numbers, dots and underscores." });
      return;
    }
    setSaving(true);
    const ok = await saveUsername(value);
    setSaving(false);
    if (!ok) {
      setTaken(true);
      return;
    }
    toast({ title: "Handle reserved", description: `Welcome to the network, @${value}.` });
    router.push("/dashboard");
  };

  const takenUsernames = new Set(usernames.map((u) => u.toLowerCase()));

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-black px-6">
      <div
        className="absolute inset-0 blur-3xl"
        style={{ background: "radial-gradient(circle at 50% 30%, rgba(201,168,106,0.18), transparent 65%)" }}
      />

      <div className="relative flex max-w-md w-full flex-col items-center gap-6">
        {/* animated mark */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative flex h-16 w-16 items-center justify-center"
        >
          <div className="absolute inset-0 rounded-[14px] border border-[#c9a86a]/40" style={{ transform: "rotate(45deg)", animation: "spin" }} />
          <div className="absolute inset-0 rounded-[14px] border border-[#c9a86a]/40" style={{ transform: "rotate(45deg)", animation: "spin 1.2s linear infinite reverse" }} />
          <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#e6cca0] to-[#c9a86a] shadow-[0_0_16px_rgba(201,168,106,0.9)]" />
        </motion.div>

        <div className="text-center">
          <h1 className="font-display text-4xl font-light text-[#f4f1ea]">One last step.</h1>
          <p className="mt-3 font-sans text-[13px] font-light leading-relaxed text-white/50">
            Your handle is your identity across every community in the ecosystem.
            Make it yours.
          </p>
        </div>

        <div className="glass-soft w-full rounded-2xl p-6">
          <label className="font-mono text-[10px] uppercase tracking-[0.35em] text-[#c9a86a]/70">
            Choose your @handle
          </label>
          <div className="relative mt-3">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-[16px] text-[#c9a86a]">@</span>
            <motion.input
              animate={taken ? { x: [0, -8, 8, -6, 6, 0] } : {}}
              transition={{ duration: 0.4 }}
              autoFocus
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              placeholder="sovereign"
              className="h-13 w-full rounded-xl border border-white/10 bg-white/[0.03] py-3.5 pl-9 pr-4 font-mono text-[16px] text-[#f4f1ea] outline-none transition placeholder:text-white/25 focus:border-[#c9a86a]/60"
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[10px] tracking-[0.2em]">
            <span className={taken ? "text-red-400/90" : "text-white/35"}>
              {taken ? "Username taken — try another." : "3–24 chars · letters, numbers, . and _"}
            </span>
            {value && !taken && (
              <span className="text-[#c9a86a]/60">
                {takenUsernames.has(value) ? "taken" : "available"}
              </span>
            )}
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl font-sans text-[12px] font-semibold uppercase tracking-[0.2em] text-black transition hover:brightness-110 disabled:opacity-50"
            style={{ background: "linear-gradient(90deg, #c9a86a, #e6cca0)" }}
          >
            {saving ? <Spinner className="h-4 w-4 text-black" /> : "Save handle"}
          </button>
        </div>

        <p className="font-sans text-[11px] font-light text-white/35">
          You can change this later in Settings.
        </p>
      </div>
    </div>
  );
}
