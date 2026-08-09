"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const WIREFRAME_DIMS = [
  { inset: "inset-0", radius: "rounded-[32px]", border: "border-[#c9a86a]/35", transform: "rotateX(55deg) rotateZ(45deg)" },
  { inset: "inset-5", radius: "rounded-[24px]", border: "border-[#e6cca0]/30", transform: "rotateY(70deg) rotateZ(25deg)" },
  { inset: "inset-10", radius: "rounded-[20px]", border: "border-white/15", transform: "rotateX(80deg) rotateY(40deg)" },
];

const BOOT_LINES = [
  "[SYS] Syncing with Kinet network...",
  "[NET] Handshake established · 0 retries",
  "[ID] Resolving sovereign handle...",
  "[OK] Gateway ready.",
];

const DURATION = 2000;

export function BootScreen({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const [lineIndex, setLineIndex] = useState(-1);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) {
      setProgress(100);
      setLineIndex(BOOT_LINES.length - 1);
      const t = setTimeout(onComplete, 300);
      return () => clearTimeout(t);
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(100, Math.round(((now - start) / DURATION) * 100));
      setProgress(p);
      if (p < 100) raf = requestAnimationFrame(tick);
      else setTimeout(onComplete, 400);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, onComplete]);

  useEffect(() => {
    if (progress >= 20) setLineIndex(0);
    if (progress >= 45) setLineIndex(1);
    if (progress >= 70) setLineIndex(2);
    if (progress >= 95) setLineIndex(3);
  }, [progress]);

  return (
    <motion.div
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-black px-6 text-center"
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
    >
      <div
        className="absolute inset-0 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(201,168,106,0.22), transparent 68%)" }}
      />
      <div className="relative flex max-w-xl flex-col items-center gap-6">
        {/* rotating wireframe */}
        <div className="relative h-44 w-44 [transform-style:preserve-3d]">
          {WIREFRAME_DIMS.map((d, i) => (
            <div
              key={i}
              className={`absolute ${d.inset} ${d.radius} ${d.border}`}
              style={{ transform: d.transform }}
            />
          ))}
          <div className="absolute inset-0 rounded-full border border-[#c9a86a]/20" />
          <div className="absolute inset-0 rounded-full border border-[#c9a86a]/10" style={{ transform: "scale(1.16)" }} />
          <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.12),transparent_48%)]" />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-3">
          <div className="font-mono text-[11px] uppercase tracking-[0.5em] text-[#c9a86a]/70">
            Booting gateway
          </div>
          <div
            className="text-[48px] font-semibold tracking-[0.2em] text-[#e6cca0]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {progress}
            <span className="text-[24px] text-[#c9a86a]/60">%</span>
          </div>
          <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#e6cca0] via-[#c9a86a] to-white transition-[width] duration-150 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 h-4 font-mono text-[12px] font-light tracking-[0.28em] text-white/55">
            {lineIndex >= 0 ? BOOT_LINES[lineIndex] : "[SYS] Initialising..."}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
