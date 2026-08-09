"use client";

/**
 * Ambient background layers shared across pages: grain overlay, gold radial
 * gradients, a thin horizontal grid, and the slowly rotating tesseract wireframe.
 */
export function GrainOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(80% 60% at 75% 110%, rgba(201,168,106,0.10) 0%, transparent 65%), radial-gradient(50% 40% at 15% -10%, rgba(244,241,234,0.04) 0%, transparent 60%), linear-gradient(180deg, #07060a 0%, #050407 55%, #020203 100%)",
        }}
      />
      <div className="grain-overlay absolute inset-0 opacity-[0.05] mix-blend-overlay" />
    </div>
  );
}

export function AmbientGlows({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div
        className="absolute left-[8%] top-[5%] h-[45vw] w-[45vw] rounded-full opacity-[0.04]"
        style={{ background: "radial-gradient(circle, #e6cca0, transparent 65%)" }}
      />
      <div
        className="absolute bottom-[-15%] right-[2%] h-[55vw] w-[55vw] rounded-full opacity-[0.04]"
        style={{ background: "radial-gradient(circle, #b08d55, transparent 65%)" }}
      />
    </div>
  );
}

export function GridFloor() {
  return (
    <div
      className="pointer-events-none absolute inset-x-[-60%] bottom-[-25%] h-[700px]"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(201,168,106,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(201,168,106,0.09) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        borderTop: "1px solid rgba(201,168,106,0.08)",
        transformOrigin: "top",
        animation: "grid-pulse 9s ease-in-out infinite",
        transform: "perspective(600px) rotateX(55deg)",
      }}
    />
  );
}

export function Tesseract({ size = 480 }: { size?: number }) {
  const faces = [
    `translateZ(${size / 2}px)`,
    `translateZ(${-size / 2}px)`,
    `rotateY(90deg) translateZ(${size / 2}px)`,
    `rotateY(-90deg) translateZ(${size / 2}px)`,
    `rotateX(90deg) translateZ(${size / 2}px)`,
    `rotateX(-90deg) translateZ(${size / 2}px)`,
  ];
  const inner = [
    `translateZ(${size / 4}px)`,
    `translateZ(${-size / 4}px)`,
    `rotateY(90deg) translateZ(${size / 4}px)`,
    `rotateY(-90deg) translateZ(${size / 4}px)`,
    `rotateX(90deg) translateZ(${size / 4}px)`,
    `rotateX(-90deg) translateZ(${size / 4}px)`,
  ];
  return (
    <div className="pointer-events-none absolute flex items-center justify-center">
      <div className="preserve-3d relative" style={{ width: size, height: size, animation: "tesseract-spin 44s linear infinite" }}>
        {faces.map((t, i) => (
          <div
            key={i}
            className="preserve-3d absolute inset-0 border border-[#c9a86a] opacity-[0.07]"
            style={{ transform: t }}
          />
        ))}
        <div className="preserve-3d absolute inset-0" style={{ animation: "tesseract-inner-spin 22s linear infinite" }}>
          {inner.map((t, i) => (
            <div
              key={i}
              className="preserve-3d absolute inset-0 border border-[#e6cca0] opacity-[0.1]"
              style={{ transform: t }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
