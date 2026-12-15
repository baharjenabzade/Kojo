"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { api } from "@/lib/client";
import { useT } from "./Lang";

type Adv = { code: string; name: string; status: string };

export function AddToAdventure({ placeId }: { placeId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [advs, setAdvs] = useState<Adv[] | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    api<{ adventures: Adv[] }>("/api/adventures").then((j) => setAdvs(j.adventures.filter((a) => a.status === "lobby")));
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  async function add(a: Adv) {
    setErr("");
    try {
      await api(`/api/adventures/${a.code}`, { action: "pin", placeId });
      setDone(a.name);
      setOpen(false);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  return (
    <div ref={ref} className="relative">
      <button className="btn btn-primary w-full" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
        {done ? t("Added to {name}", { name: done }) : t("Add to group adventure")}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 rounded-[18px] border border-line bg-sheet p-2 shadow-[var(--shadow-float)]">
          {advs === null ? (
            <p className="p-3 text-[14px] text-ink-soft">{t("Loading your adventures…")}</p>
          ) : advs.length === 0 ? (
            <div className="p-3">
              <p className="text-[14.5px]">{t("You have no adventure gathering ideas right now.")}</p>
              <Link href={`/adventures/new`} className="btn btn-ghost mt-2 w-full">{t("Start one")}</Link>
            </div>
          ) : (
            <ul>
              {advs.map((a) => (
                <li key={a.code}>
                  <button className="w-full rounded-xl px-3 py-2.5 text-start text-[14.5px] font-semibold text-pine hover:bg-sand/60" onClick={() => add(a)}>
                    {a.name}
                    <span className="meta block font-normal">{t("Guaranteed a spot on the shortlist")}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {err && <p role="alert" className="p-2 text-[13px] text-terracotta-deep">{err}</p>}
        </div>
      )}
    </div>
  );
}
