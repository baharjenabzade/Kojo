"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Map, Send } from "lucide-react";
import { useT } from "./Lang";

const QUICK = [
  { label: "Something fun", pref: "Something fun", cats: "games,entertainment,amusement" },
  { label: "Coffee & brunch", pref: "Coffee and brunch", cats: "cafe" },
  { label: "Outdoor adventures", pref: "Outdoor adventure", cats: "outdoors,gems" },
  { label: "Games & entertainment", pref: "Games and entertainment", cats: "games,entertainment" },
  { label: "Surprise me", pref: "Surprise us", cats: "" },
];

export function Assistant({ name }: { name?: string }) {
  const router = useRouter();
  const t = useT();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<(typeof QUICK)[number] | null>(null);
  const pref = text.trim() || (picked ? t(picked.pref) : "");
  const start = () => router.push(`/adventures/new${pref ? `?pref=${encodeURIComponent(pref)}` : ""}`);
  return (
    <section aria-labelledby="assist-h" className="panel relative flex h-full flex-col overflow-hidden p-5 sm:p-7">
      {/* Leaf sprig in the corner, like the greeting card in the dashboard reference: coral and slate leaves on one stem. */}
      <svg className="pointer-events-none absolute -end-2 -top-2 h-40 w-40 rtl:-scale-x-100" viewBox="0 0 120 120" aria-hidden="true">
        <path d="M118 4Q80 40 52 92" fill="none" stroke="#6c8a94" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
        {([[103, 19, 165, "#f2653f"], [89, 35, 80, "#6c8a94"], [76, 53, 170, "#f2653f"], [64, 72, 88, "#6c8a94"], [52, 92, 125, "#f2653f"]] as const).map(([x, y, a, c]) => (
          <path key={x} d="M0 0C7-7 19-7 26 0 19 7 7 7 0 0Z" fill={c} fillOpacity="0.5" transform={`translate(${x} ${y}) rotate(${a})`} />
        ))}
      </svg>
      <h2 id="assist-h" className="display relative text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold leading-[1.05] text-pine">
        {name ? t("Hey {name}!", { name }) : t("Hey!")}<br />{t("Ready to explore?")}
      </h2>
      <p className="relative mt-2 max-w-sm text-[15.5px] text-ink-soft">{t("Tell Kojo what the group feels like. It'll find ten real places and let everyone vote.")}</p>
      <form
        className="relative mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <label htmlFor="want" className="sr-only">{t("What do you want to do?")}</label>
        <div className="flex items-center gap-2 rounded-full border border-line bg-sheet p-1.5 ps-5 focus-within:border-forest">
          <input id="want" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("I want to…")} maxLength={200} className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-soft" />
          <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-white shadow-[0_8px_18px_-10px_rgb(242_101_63/0.8)] hover:bg-forest-deep" aria-label={t("Start a group adventure with this idea")}>
            <Send className="h-[18px] w-[18px] rtl:-scale-x-100" aria-hidden="true" />
          </button>
        </div>
      </form>
      <div className="relative mt-3 flex flex-wrap gap-2" role="group" aria-label={t("Quick ideas")}>
        {QUICK.map((q) => (
          <button key={q.label} type="button" aria-pressed={picked?.label === q.label} className="chip" onClick={() => setPicked(picked?.label === q.label ? null : q)}>
            {t(q.label)}
          </button>
        ))}
      </div>
      <div className="relative mt-auto flex flex-wrap gap-2 pt-6">
        <button className="btn btn-primary flex-1" onClick={start}>{t("Start a group adventure")}</button>
        <button className="btn btn-ghost" onClick={() => router.push(`/explore${picked?.cats ? `?cats=${picked.cats}` : ""}`)}>
          <Map className="h-4 w-4" aria-hidden="true" /> {t("Just browse")}
        </button>
      </div>
    </section>
  );
}
