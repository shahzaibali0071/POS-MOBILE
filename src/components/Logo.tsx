import { LOGO } from "@/lib/logo";

export function LogoMark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const { size, radius, letter, bolt } = LOGO;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} aria-hidden="true">
      <rect width={size} height={size} rx={radius} fill={onDark ? LOGO.tileOnDark : LOGO.tile} />
      {[letter, bolt].map((p) => (
        <path key={p.d} d={p.d} fill="none" stroke={p.color} strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/** Mark plus stacked "ALI / MOBILES" wordmark. Size follows the parent font size. */
export function Logo({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[0.35em] font-display font-bold ${className}`}>
      <LogoMark onDark={onDark} className="h-[1.55em] w-[1.55em] flex-none" />
      <span className="flex flex-col leading-none">
        <span className="tracking-tight">ALI</span>
        <span className="mt-[0.12em] border-t-2 border-accent pt-[0.14em] text-[0.36em] tracking-[0.38em]">MOBILES</span>
      </span>
      <span className="sr-only">Ali Mobiles</span>
    </span>
  );
}
