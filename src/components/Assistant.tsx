"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUp, Map } from "lucide-react";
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
      <svg className="pointer-events-none absolute -end-10 -top-10 h-56 w-56 text-forest" viewBox="0 0 100 100" aria-hidden="true">
        {[14, 24, 34, 44].map((r) => <circle key={r} cx="60" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity="0.13" />)}
        <path d="M60 14 63 37 86 40 63 43 60 66 57 43 34 40 57 37Z" fill="#d8896c" fillOpacity="0.55" />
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
        <div className="flex items-center gap-2 rounded-[16px] border border-line bg-paper p-1.5 ps-4 focus-within:border-forest">
          <input id="want" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("I want to…")} maxLength={200} className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-soft" />
          <button className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-forest text-white hover:bg-forest-deep" aria-label={t("Start a group adventure with this idea")}>
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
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
