"use client";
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
  const ink = light ? "#f7f1e5" : "#263d35";
  return (
    <div className="flex flex-col items-center text-center" role="status" aria-live="polite">
      <svg width="132" height="132" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke={ink} strokeOpacity="0.25" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="36" fill="none" stroke={ink} strokeWidth="2" />
        {[0, 90, 180, 270].map((a) => (
          <line key={a} x1="50" y1="9" x2="50" y2="16" stroke={ink} strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 50 50)`} />
        ))}
        <g className="origin-center animate-[kojo-search_3.2s_cubic-bezier(.45,0,.2,1)_infinite]" style={{ transformBox: "view-box" }}>
          <path d="M50 18 56 50 50 54 44 50Z" fill="#d8896c" />
          <path d="M50 82 56 50 50 46 44 50Z" fill={ink} fillOpacity="0.55" />
        </g>
        <circle cx="50" cy="50" r="3.2" fill={ink} />
      </svg>
      <p className={`display mt-5 min-h-[2.6em] max-w-xs text-[22px] font-medium leading-snug ${light ? "text-sheet" : "text-pine"}`}>{t(LINES[i])}</p>
      <style>{`@keyframes kojo-search{0%{transform:rotate(-40deg)}35%{transform:rotate(70deg)}60%{transform:rotate(15deg)}80%{transform:rotate(35deg)}100%{transform:rotate(-40deg)}}`}</style>
    </div>
  );
}
