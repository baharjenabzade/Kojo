import Link from "next/link";
import { ArrowRight, Plus, Trophy } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { PlaceArt } from "@/components/PlaceArt";
import { myAdventures, winnerPlace } from "@/lib/adventure";
import { currentUser } from "@/lib/session";
import { localeOf, placeName } from "@/lib/i18n";
import { getT } from "@/lib/lang";

export async function generateMetadata() {
  return { title: (await getT())("My adventures") };
}
export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = { lobby: "Gathering answers", generating: "Exploring", voting: "Voting", tiebreak: "Tie-breaker", done: "Decided" };

export default async function Adventures() {
  const t = await getT();
  const user = await currentUser();
  const all = user ? await myAdventures(user.id) : [];
  const winners = new Map(await Promise.all(all.map(async (a) => [a.code, await winnerPlace(a)] as const)));
  const today = new Date().toISOString().slice(0, 10);
  const groups = [
    { id: "active", title: t("Active"), items: all.filter((a) => a.status !== "done") },
    { id: "upcoming", title: t("Upcoming plans"), items: all.filter((a) => a.status === "done" && a.date >= today) },
    { id: "past", title: t("Past decisions"), items: all.filter((a) => a.status === "done" && a.date < today) },
  ];
  return (
    <AppShell>
      <div className="sheet p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="display text-[clamp(2rem,4vw,2.9rem)] font-semibold leading-tight text-pine">{t("My adventures")}</h1>
          <div className="flex gap-2">
            <Link href="/join" className="btn btn-ghost">{t("Join with a code")}</Link>
            <Link href="/adventures/new" className="btn btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> {t("New adventure")}</Link>
          </div>
        </div>
        {all.length === 0 ? (
          <div className="mt-8 rounded-[var(--radius-panel)] bg-sage/50 p-8">
            <p className="display text-[24px] font-semibold text-pine">{t("No adventures yet.")}</p>
            <p className="mt-1 text-ink-soft">{t("Start one and invite your group. It takes under a minute.")}</p>
            <Link href="/adventures/new" className="btn btn-primary mt-5">{t("Start an adventure")}</Link>
          </div>
        ) : (
          groups.filter((g) => g.items.length).map((g) => (
            <section key={g.id} className="mt-8" aria-labelledby={`g-${g.id}`}>
              <h2 id={`g-${g.id}`} className="text-[15px] font-bold text-ink-soft">{g.title}</h2>
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {g.items.map((a) => {
                  const w = winners.get(a.code);
                  return (
                    <li key={a.code}>
                      <Link href={a.status === "done" ? `/a/${a.code}/results` : `/a/${a.code}`} className="flex items-center gap-4 rounded-[var(--radius-card)] border border-line bg-sheet p-3 transition-shadow hover:shadow-[var(--shadow-soft)]">
                        {w ? <PlaceArt place={w} className="h-20 w-20 shrink-0 rounded-[14px]" /> : (
                          <span className="grid h-20 w-20 shrink-0 place-items-center rounded-[14px] bg-sand text-[13px] font-bold tracking-widest text-pine tabular" dir="ltr">{a.code}</span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className={`text-[12.5px] font-bold ${a.status === "done" ? "text-forest-deep" : "text-terracotta-deep"}`}>{t(LABEL[a.status])}</span>
                          <span className="display block truncate text-[20px] font-semibold text-pine">{a.name}</span>
                          <span className="meta block truncate">
                            {new Date(`${a.date}T${a.time}`).toLocaleDateString(localeOf(t.lang), { day: "numeric", month: "short" })} · {a.members === 1 ? t("{n} person", { n: 1 }) : t("{n} people", { n: a.members })}
                            {w && <> · <Trophy className="inline h-3.5 w-3.5" aria-hidden="true" /> {placeName(w, t.lang)}</>}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink-soft rtl:-scale-x-100" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </AppShell>
  );
}
