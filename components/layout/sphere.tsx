"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";

const MERIDIANS = [0, 24, 48, 72, 96, 120, 144];
const PARALLELS = [-60, -30, 0, 30, 60];

/**
 * The hero wireframe sphere from the landing page — a slow-rotating 3D
 * sphere of gold meridians/parallels that tilts gently with the mouse.
 */
export function HeroSphere() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const mx = useMotionValue(-0.45);
  const my = useMotionValue(0.2);
  const rotX = useSpring(useTransform(mx, [-1, 1], [-14, 14]), { stiffness: 50, damping: 20 });
  const rotY = useSpring(useTransform(my, [-1, 1], [10, 34]), { stiffness: 50, damping: 20 });

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      mx.set(Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth / 2))));
      my.set(Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 2))));
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [reduced, mx, my]);

  return (
    <div
      ref={ref}
      className="relative h-full w-full select-none"
      style={{ perspective: "1400px", perspectiveOrigin: "50% 45%" }}
      aria-hidden="true"
    >
      <div
        className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(201,168,106,0.30), transparent 65%)" }}
      />
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          rotateX: rotX,
          rotateY: rotY,
          transformStyle: "preserve-3d",
        }}
      >
        <div
          className="relative"
          style={{
            width: 420,
            height: 420,
            transformStyle: "preserve-3d",
            animation: reduced ? "none" : "sphere-spin 70s linear infinite",
          }}
        >
          {MERIDIANS.map((deg) => (
            <div
              key={`m-${deg}`}
              className="absolute inset-0 rounded-full"
              style={{ border: "1px solid rgba(244,241,234,0.08)", transform: `rotateY(${deg}deg)` }}
            />
          ))}
          {PARALLELS.map((deg) => {
            const width = 420 * Math.cos((deg * Math.PI) / 180);
            const y = (420 / 2) * Math.sin((deg * Math.PI) / 180);
            return (
              <div
                key={`p-${deg}`}
                className="absolute left-1/2 top-1/2 rounded-full"
                style={{
                  border: deg === 0 ? "1px solid rgba(201,168,106,0.55)" : "1px solid rgba(244,241,234,0.07)",
                  width,
                  height: width,
                  marginLeft: -width / 2,
                  marginTop: -width / 2,
                  transform: `translateY(${y}px) rotateX(90deg)`,
                }}
              />
            );
          })}
          <div
            className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: "#f4f1ea", boxShadow: "0 0 30px 6px rgba(201,168,106,0.7)" }}
          />
        </div>
      </motion.div>
    </div>
  );
}
