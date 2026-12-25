/** اللوجو: ورقة نتيجة عليها رقم ١، وهو نفسه أول حرف في "أول". المسارات متولدة من scripts/brand (نص محول لأشكال). */
import { WORDMARK } from "./wordmark";

export function LogoMark({ className = "h-10", fg = "currentColor", bg = "var(--color-month)" }: { className?: string; fg?: string; bg?: string }) {
  return (
    <svg viewBox="0 0 64 74" className={className} aria-hidden="true">
      <path fill={fg} d="M8 8h48a6 6 0 0 1 6 6v38L44 72H8a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" />
      <path fill={bg} d="M44 72V58a6 6 0 0 1 6-6h12z" />
      <path fill={bg} d="M26 22h13l-2.4 34h-8.8z" />
      <rect x="15" y="1" width="6" height="14" rx="3" fill={bg} stroke={fg} strokeWidth="2.4" />
      <rect x="43" y="1" width="6" height="14" rx="3" fill={bg} stroke={fg} strokeWidth="2.4" />
    </svg>
  );
}
export function Logo({ className = "h-11", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${light ? "text-white" : "text-ink"} ${className}`} role="img" aria-label="أول الشهر">
      <LogoMark className="h-full" bg={light ? "var(--color-ink)" : "var(--color-month)"} />
      <svg viewBox={WORDMARK.viewBox} className="h-[72%]" aria-hidden="true"><path fill="currentColor" d={WORDMARK.d} /></svg>
    </span>
  );
}
