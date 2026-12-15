"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { EventRow, type Ev } from "@/components/GroupActivity";
import { api } from "@/lib/client";
import { useT } from "@/components/Lang";

export default function ActivityPage() {
  const t = useT();
  const [events, setEvents] = useState<Ev[] | null>(null);
  useEffect(() => {
    const load = () =>
      api<{ events: Ev[] }>("/api/activity").then((j) => {
        setEvents(j.events);
        localStorage.setItem("kojo_seen", String(Date.now()));
      });
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, []);
  return (
    <AppShell>
      <div className="sheet mx-auto max-w-3xl p-5 sm:p-8">
        <h1 className="display text-[clamp(2rem,4vw,2.9rem)] font-semibold leading-tight text-pine">{t("Activity")}</h1>
        <p className="mt-1 text-ink-soft">{t("Updates from every adventure you're part of.")}</p>
        {events === null ? (
          <div className="grid min-h-48 place-items-center"><LoaderCircle className="h-6 w-6 animate-spin text-forest" aria-label={t("Loading")} /></div>
        ) : events.length === 0 ? (
          <div className="mt-6 rounded-[var(--radius-panel)] bg-sage/50 p-6">
            <p className="font-semibold text-pine">{t("No activity yet.")}</p>
            <Link href="/adventures/new" className="btn btn-primary mt-4">{t("Start an adventure")}</Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line" aria-live="polite">{events.map((e) => <EventRow key={e.id} e={e} />)}</ul>
        )}
      </div>
    </AppShell>
  );
}
