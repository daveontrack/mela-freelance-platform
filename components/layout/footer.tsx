import { cn } from "@/lib/utils";

export function Footer({
  className,
  online = true,
  right,
}: {
  className?: string;
  online?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <footer
      className={cn(
        "relative z-20 mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-3 border-t border-white/[0.05] px-6 py-6 sm:flex-row lg:px-10",
        className
      )}
    >
      <p className="font-sans text-[10px] tracking-[0.3em] text-white/25">
        © 2026 MELA · ONE IDENTITY · EVERY COMMUNITY
      </p>
      {right ??
        (online && (
          <p className="font-mono text-[10px] tracking-[0.3em] text-white/25">
            [ SYS: ONLINE ] · 12,412 ONLINE
          </p>
        ))}
    </footer>
  );
}
