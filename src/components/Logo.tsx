"use client";
import Link from "next/link";
import { useId } from "react";
import { useT } from "./Lang";

/**
 * The OK-pin, drawn from circles and strokes (810x810 view, hole centred at 344 500).
 * PIN: the point below the head. RING: the band round the hole, ending in the index tip; THUMB meets it across a small gap.
 * TALL and CURL: the two raised fingers. The hole is cut with a mask so the mark works on any background.
 */
const PIN = "M170.5 611.1 L345 882 L517.5 611.1 Z";
const RING = "M402.1 659.7 A170 170 0 1 0 204.7 402.5";
const THUMB = "M259 647.2 A170 170 0 0 1 174.5 487.3";
const TALL = "M491 158 C578 236 514 380 514 500";
const CURL = "M321 216 C385 204 470 232 522 330";

/** Two motion ticks: the pin is "picked". */
const TICKS = "M655 107 L617 188 M764 190 L682 241";

/**
 * kojo's mark: "where?" answered with a pin that says "OK, here".
 * animate: "intro" drops the pin in and waves the finger; "loop" keeps it bouncing and waving for loaders.
 */
export function Mark({ size = 30, light = false, color, animate }: { size?: number; light?: boolean; color?: string; animate?: "intro" | "loop" }) {
  const id = useId().replace(/:/g, "");
  const ink = color ?? (light ? "#ffffff" : "#f2653f");
  return (
    <svg width={size} height={size} viewBox="30 85 810 810" aria-hidden="true" className={animate ? `kj-mark kj-a-${animate}` : undefined} style={{ overflow: "visible" }}>
      <defs>
        <mask id={`kj-m${id}`} maskUnits="userSpaceOnUse">
          <rect x="0" y="0" width="900" height="1000" fill="#fff" />
          <circle cx="344" cy="500" r="134" fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#kj-m${id})`}>
        <path d={PIN} fill={ink} />
        <g fill="none" stroke={ink} strokeLinecap="round">
          <path d={RING} strokeWidth="72" />
          <path d={THUMB} strokeWidth="72" />
          <path d={TALL} strokeWidth="72" />
          <path className="kj-finger" style={{ ["--i" as string]: 0 }} d={CURL} strokeWidth="64" />
        </g>
      </g>
      <path d={TICKS} fill="none" stroke={light ? "rgba(255,255,255,.75)" : "#1f2430"} strokeWidth="36" strokeLinecap="round" />
    </svg>
  );
}

/** "kojo" in English, «کوجو» in Farsi: Shirazi for "where?". */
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
