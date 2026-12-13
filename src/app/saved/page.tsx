"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { PlaceCard } from "@/components/PlaceCard";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { api } from "@/lib/client";
import type { Place } from "@/lib/types";

type Saved = { place: Place; collection: string; city: string; savedAt: number };
const GROUPINGS = [
  { id: "collection", label: "Collections" },
  { id: "category", label: "Category" },
  { id: "city", label: "City" },
] as const;

export default function SavedPage() {
  const [items, setItems] = useState<Saved[] | null>(null);
  const [by, setBy] = useState<(typeof GROUPINGS)[number]["id"]>("collection");
  const [moving, setMoving] = useState<string | null>(null);
  const [newCol, setNewCol] = useState("");
  const load = () => api<{ saved: Saved[] }>("/api/saved").then((j) => setItems(j.saved));
  useEffect(() => {
    load();
  }, []);
  const groups = useMemo(() => {
    const m = new Map<string, Saved[]>();
    for (const s of items ?? []) {
      const k = by === "collection" ? s.collection : by === "city" ? s.city : CATEGORY_BY_ID[s.place.category].label;
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return [...m.entries()];
  }, [items, by]);
  const collections = [...new Set((items ?? []).map((s) => s.collection))];

  async function move(id: string, collection: string) {
    if (!collection.trim()) return;
    await api("/api/saved", { placeId: id, collection });
    setMoving(null);
    setNewCol("");
    load();
  }
  async function remove(id: string) {
    await api(`/api/saved?id=${encodeURIComponent(id)}`, undefined, "DELETE");
    load();
  }

  return (
    <AppShell>
      <div className="sheet p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="display text-[clamp(2rem,4vw,2.9rem)] font-semibold leading-tight text-pine">Saved places</h1>
          <div className="flex rounded-[12px] border border-line bg-sheet p-1" role="radiogroup" aria-label="Group saved places by">
            {GROUPINGS.map((g) => (
              <button key={g.id} role="radio" aria-checked={by === g.id} onClick={() => setBy(g.id)} className={`h-9 rounded-[9px] px-3 text-[14px] font-semibold ${by === g.id ? "bg-pine text-sheet" : "text-ink-soft hover:text-pine"}`}>{g.label}</button>
            ))}
          </div>
        </div>
        {items === null ? (
          <div className="grid min-h-60 place-items-center"><LoaderCircle className="h-6 w-6 animate-spin text-forest" aria-label="Loading" /></div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-[var(--radius-panel)] bg-sage/50 p-8">
            <p className="display text-[24px] font-semibold text-pine">Nothing saved yet.</p>
            <p className="mt-1 text-ink-soft">Tap Save on any place to keep it for later, or add it straight to an adventure.</p>
            <Link href="/explore" className="btn btn-primary mt-5">Explore places</Link>
          </div>
        ) : (
          groups.map(([name, list]) => (
            <section key={name} className="mt-8" aria-labelledby={`s-${name}`}>
              <h2 id={`s-${name}`} className="text-[16px] font-bold text-pine">{name} <span className="font-normal text-ink-soft tabular">{list.length}</span></h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <li key={s.place.id} className="space-y-2">
                    <PlaceCard p={s.place} compact />
                    <div className="flex flex-wrap items-center gap-1.5">
                      {moving === s.place.id ? (
                        <form className="flex w-full gap-1.5" onSubmit={(e) => { e.preventDefault(); move(s.place.id, newCol); }}>
                          <label htmlFor={`col-${s.place.id}`} className="sr-only">Collection name</label>
                          <input id={`col-${s.place.id}`} list="collections" className="field h-10 min-h-0 flex-1 text-[14px]" placeholder="Collection, e.g. Date night" value={newCol} onChange={(e) => setNewCol(e.target.value)} autoFocus maxLength={40} />
                          <button className="btn btn-primary h-10 min-h-0 px-3 text-[14px]">Move</button>
                          <button type="button" className="btn btn-quiet h-10 min-h-0 px-3 text-[14px]" onClick={() => setMoving(null)}>Cancel</button>
                        </form>
                      ) : (
                        <>
                          <button className="btn btn-quiet h-9 min-h-0 px-2.5 text-[13.5px]" onClick={() => { setMoving(s.place.id); setNewCol(""); }}>Move to collection</button>
                          <button className="btn btn-quiet ml-auto h-9 min-h-0 px-2.5 text-[13.5px] text-terracotta-deep" onClick={() => remove(s.place.id)} aria-label={`Remove ${s.place.name} from saved`}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        <datalist id="collections">{collections.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
    </AppShell>
  );
}
