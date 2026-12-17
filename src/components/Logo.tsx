"use client";
import Link from "next/link";
import { useId } from "react";
import { useT } from "./Lang";

/** Pin head shape: a map pin whose head is the ring of an "OK" hand. */
const PIN = "M18.72 29.1 A12 12 0 1 1 41.28 29.1 C38.5 38 34.5 48 31.2 58.8 Q30 61.2 28.8 58.8 C25.5 48 21.5 38 18.72 29.1 Z M30 17.8 a7.2 7.2 0 1 0 0.01 0 Z";
const FINGERS = [
  { d: "M35 15.5 C37 9.5 40.5 6.5 45 6", w: 4.2 },
  { d: "M39 19 C42.5 14.5 46.5 13 50.5 13.5", w: 3.9 },
  { d: "M41 23.5 C44 21.5 47 21 50 21.8", w: 3.6 },
];

/**
 * kojo's mark: "where?" answered with a pin that says "OK, here".
 * animate: "intro" drops the pin and waves the fingers once; "loop" keeps it bouncing for loaders.
 */
export function Mark({ size = 30, light = false, color, animate }: { size?: number; light?: boolean; color?: string; animate?: "intro" | "loop" }) {
  const id = useId().replace(/:/g, "");
  const ink = color ?? (light ? "#ffffff" : "#f2653f");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={animate ? `kj-mark kj-a-${animate}` : undefined} style={{ overflow: "visible" }}>
      <defs>
        {/* The small gap where thumb meets finger, cut through so it works on any background. */}
        <mask id={`kj-gap-${id}`} maskUnits="userSpaceOnUse">
          <rect x="-10" y="-10" width="84" height="84" fill="#fff" />
          <path d="M23.6 21.3 L18.4 18.3" stroke="#000" strokeWidth="2.2" strokeLinecap="round" />
        </mask>
      </defs>
      <g transform="translate(-4 1)" mask={`url(#kj-gap-${id})`}>
        <path className="kj-pin" d={PIN} fill={ink} fillRule="evenodd" />
        {FINGERS.map((f, i) => (
          <path key={i} className="kj-finger" style={{ ["--i" as string]: i }} d={f.d} fill="none" stroke={ink} strokeWidth={f.w} strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}

/** "kojo" in English, «کجو» in Farsi: Shirazi for "where?". */
export function Logo({ href = "/", light = false, size = 30 }: { href?: string; light?: boolean; size?: number }) {
  const t = useT();
  return (
    <Link href={href} className={`inline-flex items-center gap-2 rounded-xl ${light ? "text-sheet" : "text-pine"}`} aria-label={t("kojo home")}>
      <Mark size={size} light={light} />
      <span className="display text-[26px] font-semibold leading-none tracking-[-0.03em]" style={{ lineHeight: 1 }}>
        {t("kojo")}
      </span>
    </Link>
  );
}
