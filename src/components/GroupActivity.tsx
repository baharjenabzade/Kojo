"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell } from "lucide-react";
import { Avatar } from "./Avatar";
import { api, timeAgo } from "@/lib/client";
import { eventText } from "@/lib/i18n";
import { useT } from "./Lang";

export type Ev = { id: number; kind: string; text: string; created_at: number; code: string; adventure: string; actorId: string | null; actor: string | null; hue: number | null };

export function EventRow({ e, showAdventure = true }: { e: Ev; showAdventure?: boolean }) {
  const t = useT();
  return (
    <li className="flex gap-3 py-3">
      {e.actor ? <Avatar p={{ id: e.actorId ?? undefined, name: e.actor, hue: e.hue ?? 150 }} size={34} ring={false} /> : (
        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-pine text-peach"><Bell className="h-4 w-4" aria-hidden="true" /></span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] leading-snug text-ink">{eventText(e.text, t.lang)}</p>
        <p className="meta mt-0.5">
          {showAdventure && <Link href={`/a/${e.code}`} className="font-semibold text-forest-deep hover:underline">{e.adventure}</Link>}
          {showAdventure && " · "}
          {timeAgo(e.created_at, t.lang)}
        </p>
      </div>
    </li>
  );
}

export function GroupActivity() {
  const t = useT();
  const [events, setEvents] = useState<Ev[] | null>(null);
  useEffect(() => {
    const load = () => api<{ events: Ev[] }>("/api/activity").then((j) => setEvents(j.events)).catch(() => setEvents([]));
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);
  return (
    <section aria-labelledby="act-h" className="panel flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 id="act-h" className="display text-[26px] font-semibold text-pine">{t("Group activity")}</h2>
        <Link href="/activity" className="btn btn-quiet -me-2">{t("All")} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /></Link>
      </div>
      {events === null ? (
        <ul className="mt-2 space-y-3" aria-label={t("Loading activity")}>{[0, 1, 2].map((i) => <li key={i} className="h-12 animate-pulse rounded-xl bg-sand/60" />)}</ul>
      ) : events.length === 0 ? (
        <div className="mt-4 flex flex-1 flex-col items-start justify-center rounded-2xl bg-sky p-5">
          <p className="text-[15.5px] font-semibold text-pine">{t("It's quiet here.")}</p>
          <p className="mt-1 text-[14.5px] text-ink-soft">{t("When your group joins, answers questions or votes, it shows up here.")}</p>
          <Link href="/adventures/new" className="btn btn-ghost mt-4">{t("Start an adventure")}</Link>
        </div>
      ) : (
        <ul className="mt-1 divide-y divide-line" aria-live="polite">{events.slice(0, 6).map((e) => <EventRow key={e.id} e={e} />)}</ul>
      )}
    </section>
  );
}
