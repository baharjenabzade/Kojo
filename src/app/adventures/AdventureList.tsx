"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Search, Trophy, Users, X } from "lucide-react";
import { PlaceArt } from "@/components/PlaceArt";
import { hue } from "@/components/GroupInbox";
import { useT } from "@/components/Lang";
import { fmtNum, localeOf, placeName } from "@/lib/i18n";
import type { Place } from "@/lib/types";

export type Item = {
  code: string; name: string; city: string; date: string; time: string; status: string; members: number;
  group: "active" | "upcoming" | "past"; winner: Place | null;
};

const LABEL: Record<string, string> = { lobby: "Gathering answers", generating: "Exploring", voting: "Voting", tiebreak: "Tie-breaker", done: "Decided" };
// How far along the plan is: answers, exploring, voting, decided.
const STAGE: Record<string, number> = { lobby: 1, generating: 2, voting: 3, tiebreak: 3, done: 4 };
const DOT: Record<string, string> = { lobby: "bg-[#e0a526]", generating: "bg-[#3b6fb6]", voting: "bg-forest", tiebreak: "bg-forest", done: "bg-go" };
const ease = [0.16, 1, 0.3, 1] as const;

export function AdventureList({ items, initialQ }: { items: Item[]; initialQ: string }) {
  const t = useT();
  const reduce = useReducedMotion();
  const [q, setQ] = useState(initialQ);
  const [tab, setTab] = useState<"all" | Item["group"]>("all");

  const tabs = [
    { id: "all", label: t("All") },
    { id: "active", label: t("Active") },
    { id: "upcoming", label: t("Upcoming") },
    { id: "past", label: t("Past") },
  ] as const;

  const needle = q.trim().toLocaleLowerCase();
  const matches = useMemo(
    () =>
      items.filter((a) =>
        !needle || [a.name, a.code, a.city, a.winner?.name, a.winner?.nameLocal].some((v) => v?.toLocaleLowerCase().includes(needle)),
      ),
    [items, needle],
  );
  const shown = tab === "all" ? matches : matches.filter((a) => a.group === tab);
  const count = (id: (typeof tabs)[number]["id"]) => (id === "all" ? matches.length : matches.filter((a) => a.group === id).length);

  return (
    <>
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex max-w-md flex-1 items-center gap-2 rounded-full border border-line bg-sheet p-1.5 ps-4 shadow-[0_1px_3px_rgb(20_24_34/0.06)] focus-within:border-forest/50">
          <Search className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
          <label htmlFor="group-q" className="sr-only">{t("Search your groups")}</label>
          <input id="group-q" type="search" dir="auto" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder={t("Search by name, code or place…")} className="h-9 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden" />
          {q && (
            <button type="button" onClick={() => setQ("")} className="grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-sand hover:text-pine" aria-label={t("Clear search")}>
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div role="tablist" aria-label={t("Show")} className="flex gap-1 overflow-x-auto rounded-full bg-sand p-1">
          {tabs.map((x) => {
            const on = tab === x.id;
            return (
              <button key={x.id} role="tab" aria-selected={on} onClick={() => setTab(x.id)} className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors ${on ? "text-sheet" : "text-ink-soft hover:text-pine"}`}>
                {on && <motion.span layoutId="adv-tab" className="absolute inset-0 rounded-full bg-pine" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative flex items-center gap-1.5">
                  {x.label}
                  <span className={`rounded-full px-1.5 text-[12px] tabular ${on ? "bg-sheet/20" : "bg-sheet"}`}>{fmtNum(count(x.id), t.lang)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">{t("{n} groups shown", { n: shown.length })}</p>
      {shown.length === 0 ? (
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-8 rounded-[24px] border border-dashed border-line p-8 text-center text-ink-soft">
          {needle ? t("No groups match “{q}”.", { q: q.trim() }) : t("Nothing here yet.")}
        </motion.p>
      ) : (
        <motion.ul layout className="mt-6 grid gap-4 md:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={!reduce}>
            {shown.map((a, i) => (
              <motion.li
                key={a.code}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.18 } }}
                transition={{ duration: 0.5, delay: Math.min(i, 8) * 0.06, ease }}
              >
                <Card a={a} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </>
  );
}

function Card({ a }: { a: Item }) {
  const t = useT();
  const when = new Date(`${a.date}T${a.time}`);
  const loc = localeOf(t.lang);
  const h = hue(a.code);
  // Whole days from today, so "today", "tomorrow", "in 3 days" read naturally in either language.
  const days = Math.round((new Date(`${a.date}T00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000);
  const rel = new Intl.RelativeTimeFormat(loc, { numeric: "auto" }).format(days, "day");
  const stage = STAGE[a.status] ?? 1;
  const live = a.status === "voting" || a.status === "tiebreak";
  return (
    <Link
      href={a.status === "done" ? `/a/${a.code}/results` : `/a/${a.code}`}
      className="group relative flex overflow-hidden rounded-[24px] bg-sheet shadow-[0_1px_3px_rgb(20_24_34/0.07)] ring-1 ring-line transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgb(20_24_34/0.35)]"
    >
      {/* Date stub, tinted per group, torn from the card by a dashed line. */}
      <span className="relative flex w-24 shrink-0 flex-col items-center justify-center border-e-2 border-dashed border-sheet py-4 text-pine" style={{ background: `hsl(${h} 72% 88%)` }}>
        <span className="text-[12px] font-bold uppercase tracking-[0.08em] opacity-70">{when.toLocaleDateString(loc, { weekday: "short" })}</span>
        <span className="display text-[34px] font-semibold leading-none tabular">{when.toLocaleDateString(loc, { day: "numeric" })}</span>
        <span className="text-[13px] font-semibold">{when.toLocaleDateString(loc, { month: "short" })}</span>
        <span className="absolute -end-2 -top-2 h-4 w-4 rounded-full bg-paper" aria-hidden="true" />
        <span className="absolute -bottom-2 -end-2 h-4 w-4 rounded-full bg-paper" aria-hidden="true" />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-2 p-4 pe-10">
        <span className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-[12.5px] font-bold text-pine">
            <span className="relative flex h-2 w-2">
              {live && <span className={`absolute inset-0 animate-ping rounded-full ${DOT[a.status]} opacity-60`} />}
              <span className={`relative h-2 w-2 rounded-full ${DOT[a.status] ?? "bg-line"}`} />
            </span>
            {t(LABEL[a.status] ?? a.status)}
          </span>
          <span className={`text-[12.5px] font-semibold ${days === 0 ? "text-forest-deep" : "text-ink-soft"}`}>{rel}</span>
        </span>

        <span dir="auto" className="display truncate text-[21px] font-semibold leading-tight text-pine">{a.name}</span>

        <span className="meta flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden="true" />{a.members === 1 ? t("{n} person", { n: 1 }) : t("{n} people", { n: a.members })}</span>
          <span className="tabular">{when.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })}</span>
          <span dir="ltr" className="font-mono text-[12px] tracking-[0.12em]">{a.code}</span>
        </span>

        {a.winner ? (
          <span className="mt-auto flex items-center gap-2 rounded-[14px] bg-paper p-1.5 pe-3">
            <PlaceArt place={a.winner} className="h-9 w-9 shrink-0 rounded-[10px]" />
            <Trophy className="h-3.5 w-3.5 shrink-0 text-forest" aria-label={t("Winner")} />
            <span dir="auto" className="truncate text-[13.5px] font-semibold text-pine">{placeName(a.winner, t.lang)}</span>
          </span>
        ) : (
          <span className="mt-auto flex gap-1" role="img" aria-label={t("Step {a} of {b}", { a: stage, b: 4 })}>
            {[1, 2, 3, 4].map((s) => (
              <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                {s <= stage && <motion.span className="block h-full rounded-full bg-forest" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 0.5, delay: 0.3 + s * 0.12, ease }} />}
              </span>
            ))}
          </span>
        )}
      </span>

      <ArrowRight className="absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft transition-transform duration-300 group-hover:translate-x-1 group-hover:text-forest rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden="true" />
    </Link>
  );
}
