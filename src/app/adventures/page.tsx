import Image from "next/image";
import Link from "next/link";
import { Plus, Ticket } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { myAdventures, winnerPlace } from "@/lib/adventure";
import { currentUser } from "@/lib/session";
import { fmtNum } from "@/lib/i18n";
import { getT } from "@/lib/lang";
import alley from "../../../public/art/alley-watercolor.webp";
import { AdventureList, type Item } from "./AdventureList";

export async function generateMetadata() {
  return { title: (await getT())("My adventures") };
}
export const dynamic = "force-dynamic";

export default async function Adventures({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const t = await getT();
  const user = await currentUser();
  const all = user ? await myAdventures(user.id) : [];
  const today = new Date().toISOString().slice(0, 10);
  const items: Item[] = await Promise.all(
    all.map(async (a) => ({
      code: a.code, name: a.name, city: a.city, date: a.date, time: a.time, status: a.status, members: a.members,
      group: a.status !== "done" ? "active" : a.date >= today ? "upcoming" : "past",
      winner: (await winnerPlace(a)) ?? null,
    })),
  );
  const q = String((await searchParams).q ?? "").slice(0, 60);
  const open = items.filter((a) => a.group === "active").length;
  const decided = items.length - open;

  return (
    <AppShell>
      <div className="sheet p-3 sm:p-5">
        {/* Banner: a watercolor street drifting slowly behind the title. */}
        <header className="relative overflow-hidden rounded-[28px] bg-pine">
          <Image src={alley} alt="" fill priority quality={90} placeholder="blur" sizes="100vw" className="join-drift object-cover object-[50%_45%]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(20_24_34/0.78)_0%,rgb(20_24_34/0.35)_55%,rgb(20_24_34/0.05)_100%)] rtl:bg-[linear-gradient(270deg,rgb(20_24_34/0.78)_0%,rgb(20_24_34/0.35)_55%,rgb(20_24_34/0.05)_100%)]" aria-hidden="true" />
          <div className="relative flex min-h-56 flex-col justify-between gap-6 p-5 sm:min-h-64 sm:p-8">
            <div className="flex flex-wrap justify-end gap-2">
              <Link href="/join" className="btn bg-sheet/90 text-pine backdrop-blur-sm hover:bg-sheet"><Ticket className="h-4 w-4" aria-hidden="true" /> {t("Join with a code")}</Link>
              <Link href="/adventures/new" className="btn btn-primary"><Plus className="h-4 w-4" aria-hidden="true" /> {t("New adventure")}</Link>
            </div>
            <div>
              <h1 className="display join-rise text-[clamp(2.3rem,5vw,3.6rem)] font-semibold leading-none text-sheet [text-shadow:0_2px_16px_rgb(20_24_34/0.4)]">{t("My adventures")}</h1>
              {items.length > 0 && (
                <p className="join-rise mt-3 flex flex-wrap gap-2" style={{ animationDelay: "120ms" }}>
                  <span className="rounded-full bg-sheet/15 px-3 py-1 text-[14px] font-semibold text-sheet backdrop-blur-sm">{t("{n} open", { n: fmtNum(open, t.lang) })}</span>
                  <span className="rounded-full bg-sheet/15 px-3 py-1 text-[14px] font-semibold text-sheet backdrop-blur-sm">{t("{n} decided", { n: fmtNum(decided, t.lang) })}</span>
                </p>
              )}
            </div>
          </div>
        </header>

        <div className="px-2 pb-4 sm:px-3">
          {items.length === 0 ? (
            <div className="mt-6 rounded-[var(--radius-panel)] bg-sage/50 p-8">
              <p className="display text-[24px] font-semibold text-pine">{t("No adventures yet.")}</p>
              <p className="mt-1 text-ink-soft">{t("Start one and invite your group. It takes under a minute.")}</p>
              <Link href="/adventures/new" className="btn btn-primary mt-5">{t("Start an adventure")}</Link>
            </div>
          ) : (
            <AdventureList items={items} initialQ={q} />
          )}
        </div>
      </div>
    </AppShell>
  );
}
