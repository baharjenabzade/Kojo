"use client";
import { Mark } from "./Logo";
import { useEffect, useState } from "react";
import { useT } from "./Lang";

const LINES = [
  "Exploring your city's possibilities…",
  "Finding places everyone might enjoy…",
  "Combining everyone's preferences…",
  "Checking opening hours and needs…",
  "Your shortlist is almost ready.",
];

/** Small compass whose needle searches, with rotating status lines. */
export function CompassLoader({ light = false }: { light?: boolean }) {
  const t = useT();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, LINES.length - 1)), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
      {/* The kojo pin hopping on the spot while places are found. */}
      <div className="flex flex-col items-center gap-1.5" aria-hidden="true">
        <Mark size={96} light={light} animate="loop" />
        <span className={`kj-shadow h-2.5 w-14 rounded-full ${light ? "bg-sheet/25" : "bg-pine/15"}`} />
      </div>
      <p className={`display mt-5 min-h-[2.6em] max-w-xs text-[22px] font-medium leading-snug ${light ? "text-sheet" : "text-pine"}`}>{t(LINES[i])}</p>
    </div>
  );
}
