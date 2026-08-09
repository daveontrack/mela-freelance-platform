"use client";

import { motion } from "framer-motion";
import type { HubKey } from "@/types";
import { HUBS } from "@/types";

const STARS = Array.from({ length: 120 }, (_, i) => ({
  id: i,
  x: (Math.random() - 0.5) * 120,
  y: (Math.random() - 0.5) * 120,
  delay: Math.random() * 0.4,
  duration: 0.3 + Math.random() * 0.4,
  size: 1 + Math.random() * 3,
}));

const LINES = Array.from({ length: 40 }, (_, i) => ({
  id: i,
  y: Math.random() * 100,
  delay: Math.random() * 0.3,
  duration: 0.2 + Math.random() * 0.3,
  dir: Math.random() > 0.5 ? 1 : -1,
  width: 60 + Math.random() * 140,
  opacity: 0.4 + Math.random() * 0.6,
}));

/**
 * The portal/warp overlay shown when entering a hub. After ~2.8s it navigates.
 */
export function WarpPortal({
  hub,
  active,
  onDone,
}: {
  hub: HubKey;
  active: boolean;
  onDone: () => void;
}) {
  const info = HUBS[hub];
  return (
    <motion.div
      className="absolute inset-0 z-[100] overflow-hidden bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: active ? 1 : 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      onAnimationComplete={() => {
        if (active) setTimeout(onDone, 2600);
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 h-4 w-4 rounded-full"
        style={{
          background: info.color,
          animation: active ? "portal-ring-expand 3s ease-in-out forwards" : "none",
        }}
      />
      {STARS.map((s) => (
        <div
          key={s.id}
          className="absolute left-1/2 top-1/2 rounded-full bg-white"
          style={{
            width: s.size,
            height: s.size,
            ["--star-x" as string]: `${s.x}px`,
            ["--star-y" as string]: `${s.y}px`,
            animation: active ? `warp-star ${s.duration}s ${s.delay}s ease-in infinite` : "none",
            opacity: active ? 1 : 0,
          }}
        />
      ))}
      {LINES.map((l) => (
        <div
          key={l.id}
          className="absolute left-0"
          style={{
            top: `${l.y}%`,
            width: l.width,
            height: 1,
            background: `linear-gradient(90deg, transparent, ${info.color}, transparent)`,
            opacity: active ? l.opacity : 0,
            ["--line-dir" as string]: `${l.dir * 200}px`,
            animation: active ? `warp-line ${l.duration}s ${l.delay}s ease-out infinite` : "none",
            left: l.dir > 0 ? "40%" : "auto",
            right: l.dir < 0 ? "40%" : "auto",
          }}
        />
      ))}
      <div className="absolute inset-0 flex items-center justify-center">
        <p
          className="font-sans text-[12px] font-bold uppercase tracking-[0.6em] text-[#c9a86a]"
          style={{
            animation: active ? "warp-tunnel 3s ease-in forwards" : "none",
            opacity: active ? 1 : 0,
          }}
        >
          Entering {info.title}
        </p>
      </div>
    </motion.div>
  );
}
