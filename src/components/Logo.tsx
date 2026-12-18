"use client";
import Link from "next/link";
import { useId } from "react";
import { useT } from "./Lang";

/** Pin body with a round hole: the "O" of an OK hand (660x720 drawing). */
const BODY = "M272 670 C225 625 108 500 76 410 C48 330 80 252 140 220 C198 190 272 195 318 222 C360 222 400 230 430 250 C462 300 468 380 447 440 C420 520 330 615 288 668 Q280 678 272 670 Z";
/** The two fingers curling over the top. */
const INDEX = "M238 152 Q292 158 332 212";
const FINGER = "M355 112 Q422 162 438 290";
/** Two motion ticks: the pin is "picked". */
const TICKS = "M488 88 L464 142 M512 180 L572 150";

/**
 * kojo's mark: "where?" answered with a pin that says "OK, here".
 * animate: "intro" drops the pin and waves the finger once; "loop" keeps it bouncing for loaders.
 */
export function Mark({ size = 30, light = false, color, animate }: { size?: number; light?: boolean; color?: string; animate?: "intro" | "loop" }) {
  const id = useId().replace(/:/g, "");
  const ink = color ?? (light ? "#ffffff" : "#f2653f");
  return (
    <svg width={size} height={size} viewBox="20 60 620 620" aria-hidden="true" className={animate ? `kj-mark kj-a-${animate}` : undefined} style={{ overflow: "visible" }}>
      <defs>
        {/* The hole is cut through, so the mark works on any background. */}
        <mask id={`kj-hole-${id}`} maskUnits="userSpaceOnUse">
          <rect x="0" y="0" width="720" height="720" fill="#fff" />
          <circle cx="258" cy="375" r="95" fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#kj-hole-${id})`} fill={ink} stroke={ink} strokeLinecap="round" strokeWidth="58">
        <path className="kj-pin" d={BODY} stroke="none" />
        <path d={INDEX} fill="none" />
        <path className="kj-finger" style={{ ["--i" as string]: 0, transformOrigin: "50% 100%" }} d={FINGER} fill="none" />
      </g>
      <path d={TICKS} fill="none" stroke={light ? "rgba(255,255,255,.75)" : "#1f2430"} strokeWidth="22" strokeLinecap="round" />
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
