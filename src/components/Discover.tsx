"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { PlaceCard, type CardPlace } from "./PlaceCard";
import { api } from "@/lib/client";
import { useT } from "./Lang";

const TABS = [
  { id: "near", label: "Near the centre", cats: "cafe,restaurant,culture,outdoors,games,entertainment", radius: 2 },
  { id: "gems", label: "Hidden gems", cats: "gems", radius: 6 },
  { id: "culture", label: "Arts & culture", cats: "culture", radius: 6 },
  { id: "play", label: "Games & fun", cats: "games,entertainment,amusement", radius: 8 },
  { id: "outdoors", label: "Outdoors", cats: "outdoors", radius: 5 },
];

export function Discover({ lat, lng }: { lat: number; lng: number }) {
  const t = useT();
  const [tab, setTab] = useState(TABS[0]);
  const [places, setPlaces] = useState<CardPlace[] | null>(null);
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    let live = true;
    setPlaces(null);
    setError("");
    api<{ places: CardPlace[] }>(`/api/places?lat=${lat}&lng=${lng}&radius=${tab.radius}&cats=${tab.cats}&limit=60&images=24`)
      .then((j) => {
        if (!live) return;
        // Lead with places that have a real photo; keep variety by category.
        const sorted = [...j.places].sort((a, b) => Number(!!b.image) - Number(!!a.image));
        const out: CardPlace[] = [];
        const per: Record<string, number> = {};
        for (const p of sorted) if ((per[p.category] = (per[p.category] ?? 0) + 1) <= 3 && out.length < 10) out.push(p);
        setPlaces(out);
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [tab, lat, lng, nonce]);
  const scroll = (dir: number) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" }); // physical left/right in both directions
  return (
    <section aria-labelledby="discover-h" className="panel p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="discover-h" className="display text-[26px] font-semibold text-pine">{t("Discover places")}</h2>
        <div className="flex items-center gap-1">
          <button className="grid h-10 w-10 place-items-center rounded-xl border border-line text-pine hover:bg-sand/60" onClick={() => scroll(-1)} aria-label={t("Scroll places left")}><ChevronLeft className="h-4 w-4" /></button>
          <button className="grid h-10 w-10 place-items-center rounded-xl border border-line text-pine hover:bg-sand/60" onClick={() => scroll(1)} aria-label={t("Scroll places right")}><ChevronRight className="h-4 w-4" /></button>
          <Link href={`/explore?cats=${tab.cats}`} className="btn btn-quiet ms-1 hidden sm:inline-flex">{t("Map view")} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /></Link>
        </div>
      </div>
      <div role="tablist" aria-label={t("Place lists")} className="-mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {TABS.map((x) => (
          <button key={x.id} role="tab" aria-selected={tab.id === x.id} data-on={tab.id === x.id} className="chip shrink-0" onClick={() => setTab(x)}>
            {t(x.label)}
          </button>
        ))}
      </div>
      <div className="mt-4" role="tabpanel" aria-busy={!places && !error}>
        {error ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl bg-sand/50 p-5">
            <p className="text-[15px] text-ink">{error}</p>
            <button className="btn btn-ghost" onClick={() => setNonce((n) => n + 1)}><RefreshCw className="h-4 w-4" aria-hidden="true" /> {t("Try again")}</button>
          </div>
        ) : !places ? (
          <ul className="flex gap-3 overflow-hidden" aria-label={t("Loading places")}>
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="w-[230px] shrink-0 animate-pulse overflow-hidden rounded-[var(--radius-card)] border border-line">
                <div className="aspect-[16/10] bg-sand" />
                <div className="space-y-2 p-3.5"><div className="h-3 w-1/2 rounded bg-sand" /><div className="h-4 w-3/4 rounded bg-sand" /><div className="h-3 w-2/3 rounded bg-sand" /></div>
              </li>
            ))}
          </ul>
        ) : places.length === 0 ? (
          <p className="rounded-2xl bg-sand/50 p-5 text-[15px]">{t("Nothing on the map here yet for this list.")} <Link className="font-semibold text-forest-deep underline" href="/explore">{t("Try a wider search")}</Link></p>
        ) : (
          <ul ref={row} className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
            {places.map((p) => (
              <li key={p.id} className="w-[230px] shrink-0 snap-start sm:w-[250px]"><PlaceCard p={p} compact /></li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
