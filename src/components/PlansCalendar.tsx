"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Users } from "lucide-react";
import { useT } from "./Lang";
import { CategoryIcon } from "./CategoryIcon";
import { localeOf } from "@/lib/i18n";
import type { CategoryId } from "@/lib/types";

export type Plan = { code: string; name: string; date: string; time: string; status: string; category: CategoryId | null; members: number };

// Each kind of plan gets its own accent; the card picture is a simple flat scene drawn in it.
const ACCENT: Record<string, string> = { cafe: "#f2653f", restaurant: "#c4441f", games: "#3d7cc9", amusement: "#e0a21b", culture: "#7b5cc4", outdoors: "#2f9a5a", entertainment: "#d9476b" };
const accentFor = (c: CategoryId | null) => (c && ACCENT[c]) || "#f2653f";
// Soft card tint so a busy week still reads at a glance.
const TINT: Record<string, string> = { cafe: "bg-peach/55", restaurant: "bg-sage", games: "bg-sky", amusement: "bg-[#fff1c9]", culture: "bg-[#efe7fb]", outdoors: "bg-[#e3f4e6]", entertainment: "bg-[#ffe3ea]" };
const tintFor = (c: CategoryId | null) => (c && TINT[c]) || "bg-sand";

const STATUS: Record<string, string> = {
  lobby: "Gathering preferences",
  generating: "Kojo is exploring",
  voting: "Voting is open",
  tiebreak: "Tie-breaker round",
  done: "Decided",
};

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** A week of plans, one column per day: weeks start on Saturday in Farsi (Solar Hijri dates) and Monday in English. */
export function PlansCalendar({ plans }: { plans: Plan[] }) {
  const t = useT();
  const fa = t.lang === "fa";
  const loc = localeOf(t.lang);
  // "Today" is only known in the browser (the server may sit in another time zone).
  const [today, setToday] = useState<Date | null>(null);
  const [start, setStart] = useState<Date | null>(null);
  const weekOf = (d: Date) => addDays(d, -((d.getDay() - (fa ? 6 : 1) + 7) % 7));
  useEffect(() => {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    setToday(d);
    // Open on the week of the next plan, so a new visitor sees something.
    const next = plans.map((p) => p.date).filter((x) => x >= iso(d)).sort()[0];
    setStart(weekOf(next ? new Date(`${next}T12:00`) : d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const byDay = useMemo(() => {
    const m = new Map<string, Plan[]>();
    for (const p of [...plans].sort((a, b) => a.time.localeCompare(b.time))) m.set(p.date, [...(m.get(p.date) ?? []), p]);
    return m;
  }, [plans]);

  if (!today || !start) return <section aria-label={t("Upcoming schedule")} className="panel min-h-[440px] p-5" />;

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const todayIso = iso(today);
  const range = new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "numeric" }).formatRange(days[0], days[6]);
  const empty = days.every((d) => !byDay.has(iso(d)));

  return (
    <section aria-labelledby="cal-h" className="panel flex h-full flex-col p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="cal-h" className="display text-[26px] font-semibold text-pine">{t("Upcoming schedule")}</h2>
        <div className="flex items-center gap-1.5">
          <button className="grid h-10 w-10 place-items-center rounded-full border border-line hover:bg-sand" onClick={() => setStart(addDays(start, -7))} aria-label={t("Previous week")}>
            <ChevronLeft className="h-4.5 w-4.5 rtl:-scale-x-100" aria-hidden="true" />
          </button>
          <button className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-3.5 text-[14px] font-semibold text-pine hover:bg-sand" onClick={() => setStart(weekOf(today))} title={t("Back to this week")}>
            <CalendarDays className="h-4 w-4 text-ink-soft" aria-hidden="true" /> {range}
          </button>
          <button className="grid h-10 w-10 place-items-center rounded-full border border-line hover:bg-sand" onClick={() => setStart(addDays(start, 7))} aria-label={t("Next week")}>
            <ChevronRight className="h-4.5 w-4.5 rtl:-scale-x-100" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative mt-4 flex-1 overflow-x-auto overscroll-x-contain rounded-[18px] border border-line">
        <ol className="grid h-full min-w-[600px] grid-cols-7">
          {days.map((d) => {
            const key = iso(d);
            const ps = byDay.get(key) ?? [];
            const isToday = key === todayIso;
            return (
              <li key={key} className="group/day flex min-h-[340px] flex-col border-line [&:not(:first-child)]:border-s">
                <p className={`flex items-baseline justify-center gap-1.5 border-b-2 py-2.5 text-[13.5px] ${isToday ? "border-forest font-bold text-forest" : "border-line text-ink-soft"}`}>
                  <span>{d.toLocaleDateString(loc, { weekday: "short" })}</span>
                  <span className={`tabular ${isToday ? "" : "font-semibold text-pine"}`}>{d.toLocaleDateString(loc, { day: "numeric" })}</span>
                  {isToday && <span className="sr-only">{t("Today")}</span>}
                </p>
                <ul className="flex flex-1 flex-col gap-2 p-1.5">
                  {ps.map((p) => (
                    <li key={p.code}>
                      <Link href={`/a/${p.code}`} className={`group block overflow-hidden rounded-[14px] ${tintFor(p.category)} transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)]`}>
                        <span className="relative block aspect-[4/3] overflow-hidden">
                          <PlanArt category={p.category} />
                        </span>
                        <span className="block p-2">
                          <span dir="auto" className="line-clamp-2 text-[13.5px] font-bold leading-tight text-pine">{p.name}</span>
                          <span className="mt-1 flex items-center gap-1 text-[12px] text-ink-soft tabular"><Clock className="h-3 w-3" aria-hidden="true" />{new Date(`${p.date}T${p.time}`).toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" })}</span>
                          <span className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-soft tabular"><Users className="h-3 w-3" aria-hidden="true" />{p.members.toLocaleString(loc)}</span>
                          <span className="mt-1 block text-[11.5px] font-semibold leading-tight text-forest-deep">{t(STATUS[p.status] ?? "")}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {key >= todayIso && (
                    <li className="mt-auto">
                      <Link
                        href={`/adventures/new?date=${key}`}
                        className="flex h-9 items-center justify-center rounded-[12px] border border-dashed border-line text-ink-soft opacity-60 transition-opacity hover:border-forest hover:text-forest focus-visible:opacity-100 group-hover/day:opacity-100"
                        aria-label={t("Plan something for {day}", { day: d.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" }) })}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </li>
                  )}
                </ul>
              </li>
            );
          })}
        </ol>
        {empty && (
          <p className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto w-fit max-w-[85%] -translate-y-1/2 rounded-full bg-sheet px-4 py-2 text-center text-[14px] text-ink-soft shadow-[var(--shadow-soft)]">
            {t("Nothing planned this week. Tap + on a day to start one.")}
          </p>
        )}
      </div>
    </section>
  );
}

/** Flat little scene: a sun, rolling hills and the plan's category icon, all in one accent colour. */
function PlanArt({ category }: { category: CategoryId | null }) {
  const c = accentFor(category);
  return (
    <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-105" style={{ background: `color-mix(in srgb, ${c} 16%, #fff)` }} aria-hidden="true">
      <svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <circle cx="96" cy="22" r="13" fill={c} opacity=".28" />
        <path d="M0 66C22 54 40 56 62 64s44 6 58-4v30H0Z" fill={c} opacity=".22" />
        <path d="M0 76c26-10 48-8 70-2s36 4 50-2v18H0Z" fill={c} opacity=".38" />
      </svg>
      <span className="absolute left-1/2 top-[44%] grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white shadow-sm" style={{ color: c }}>
        {category ? <CategoryIcon id={category} className="h-5 w-5" /> : <CalendarDays className="h-5 w-5" />}
      </span>
    </span>
  );
}
