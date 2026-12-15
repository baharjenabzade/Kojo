"use client";
import Link from "next/link";
import { useT } from "./Lang";

/** Compass rose with a four-point star; the north point is the "you are here" needle. */
export function Mark({ size = 30, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? "#f7f1e5" : "#263d35";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="12" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M16 1.8v3.4M16 26.8v3.4M1.8 16h3.4M26.8 16h3.4" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16 6 18.2 13.8 26 16 18.2 18.2 16 26 13.8 18.2 6 16 13.8 13.8Z" fill="#d8896c" />
      <path d="M16 6 18.2 13.8 16 16 13.8 13.8Z" fill={ink} />
      <circle cx="16" cy="16" r="1.5" fill={light ? "#263d35" : "#fffefa"} />
    </svg>
  );
}

/** "kojo" in English, «کجو» in Farsi: Shirazi for "where?". */
export function Logo({ href = "/", light = false, size = 30 }: { href?: string; light?: boolean; size?: number }) {
  const t = useT();
  return (
    <Link href={href} className={`inline-flex items-center gap-2 rounded-xl ${light ? "text-sheet" : "text-pine"}`} aria-label={t("kojo home")}>
      <Mark size={size} light={light} />
      <span className="display text-[26px] font-semibold leading-none tracking-[-0.03em]" style={{ fontVariationSettings: '"SOFT" 100, "opsz" 72', lineHeight: 1 }}>
        {t("kojo")}
      </span>
    </Link>
  );
}
