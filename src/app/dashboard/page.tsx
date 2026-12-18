import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, Compass, MapPin } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { Assistant } from "@/components/Assistant";
import { AvatarStack } from "@/components/Avatar";
import { Discover } from "@/components/Discover";
import { GroupActivity } from "@/components/GroupActivity";
import { myAdventures, planCategory, viewState } from "@/lib/adventure";
import { PlansCalendar } from "@/components/PlansCalendar";
import { GroupInbox } from "@/components/GroupInbox";
import { cookies } from "next/headers";
import { CityRefresh } from "@/components/CityPicker";
import { cityById, CITY_COOKIE } from "@/lib/cities";
import { currentUser } from "@/lib/session";
import rooftops from "../../../public/art/rooftops.webp";
import { localeOf } from "@/lib/i18n";
import { getT } from "@/lib/lang";

export async function generateMetadata() {
  return { title: (await getT())("Home") };
}
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  lobby: "Gathering preferences",
  generating: "Kojo is exploring",
  voting: "Voting is open",
  tiebreak: "Tie-breaker round",
  done: "Decided",
};

export default async function Dashboard() {
  const t = await getT();
  const user = await currentUser();
  const city = cityById((await cookies()).get(CITY_COOKIE)?.value);
  const mine = user ? await myAdventures(user.id) : [];
  // Feature the next plan on the calendar; if every open plan's time has passed, the newest one.
  const open = mine.filter((a) => a.status !== "done");
  const at = (a: (typeof mine)[number]) => new Date(`${a.date}T${a.time}`).getTime();
  const now = Date.now();
  const active = open.filter((a) => at(a) >= now).sort((x, y) => at(x) - at(y))[0] ?? open[0];
  const plans = await Promise.all(
    mine.map(async (a) => ({ code: a.code, name: a.name, date: a.date, time: a.time, status: a.status, members: a.members, category: await planCategory(a) })),
  );
  const view = active ? await viewState(active, user) : null;
  const when = view ? new Date(`${view.date}T${view.time}`) : null;

  return (
    <AppShell wide>
      <div className="sheet grid gap-4 p-3 sm:p-4 lg:grid-cols-12 lg:gap-5 lg:p-5">
        {/* Upper-left: the city, illustrated */}
        <section aria-labelledby="city-h" className="relative lg:col-span-7">
          <div className="relative min-h-[340px] overflow-hidden rounded-[var(--radius-panel)] sm:min-h-[400px] lg:h-full">
            <Image src={rooftops} alt="" fill priority quality={90} placeholder="blur" sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover object-[50%_35%]" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(20_24_34/0.72)_0%,rgb(20_24_34/0.25)_38%,rgb(20_24_34/0)_60%)]" aria-hidden="true" />
            <div className="relative flex items-start justify-between gap-4 p-5 sm:p-7">
              <div>
                <h1 id="city-h" className="display flex items-center gap-2 text-[clamp(2.4rem,5vw,3.8rem)] font-semibold leading-none text-sheet [text-shadow:0_2px_14px_rgb(20_24_34/0.45)]">
                  <MapPin className="h-[0.6em] w-[0.6em] shrink-0 text-peach" aria-hidden="true" />{t(city.name)}
                </h1>
                <div className="mt-3"><CityRefresh value={city.id} light /></div>
              </div>
              {view && (
                <Link href={`/a/${view.code}`} className="flex items-center gap-2 rounded-2xl bg-sheet/90 py-1.5 ps-1.5 pe-3 shadow-[var(--shadow-soft)] backdrop-blur-sm" aria-label={t("{n} people in {name}", { n: view.members.length, name: view.name })}>
                  <AvatarStack people={view.members} size={30} max={3} />
                </Link>
              )}
            </div>
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-4 sm:p-6">
              {view ? (
                <article className="w-full max-w-[340px] rounded-[20px] bg-sheet p-4 shadow-[var(--shadow-float)]">
                  <h2 className="display text-[22px] font-semibold leading-tight text-pine">{view.name}</h2>
                  <p className="meta mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{when!.toLocaleDateString(localeOf(t.lang), { day: "numeric", month: "short" })}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{when!.toLocaleTimeString(localeOf(t.lang), { hour: "numeric", minute: "2-digit" })}</span>
                    <span className="font-semibold text-forest-deep">{t(STATUS[view.status])}</span>
                    <span className="tabular">{t("{a}/{b} answered", { a: view.members.filter((m) => m.prefsDone).length, b: view.members.length })}</span>
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link href={view.status === "voting" || view.status === "tiebreak" ? `/a/${view.code}/vote` : `/a/${view.code}`} className="btn btn-primary flex-1">
                      {view.status === "voting" || view.status === "tiebreak" ? t("Vote now") : t("Open adventure")}
                    </Link>
                  </div>
                </article>
              ) : (
                <article className="w-full max-w-[340px] rounded-[20px] bg-sheet p-4 shadow-[var(--shadow-float)]">
                  <h2 className="display text-[22px] font-semibold leading-tight text-pine">{t("Find your next spot")}</h2>
                  <p className="mt-1 text-[14.5px] text-ink-soft">{t("Cafés, parks, museums and hidden corners, all from the live city map.")}</p>
                </article>
              )}
              <Link href="/explore" className="btn btn-pine hidden h-12 px-5 shadow-[var(--shadow-float)] sm:inline-flex">
                <Compass className="h-4.5 w-4.5 text-peach" aria-hidden="true" /> {t("Explore")}
              </Link>
            </div>
          </div>
        </section>

        {/* Upper-right: the assistant */}
        <div className="lg:col-span-5">
          <Assistant name={user?.name || undefined} />
        </div>

        {/* Your plans by day, each with a picture of what the group is into */}
        <div className="min-w-0 lg:col-span-7">
          <PlansCalendar plans={plans} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <GroupInbox />
        </div>

        {/* Lower-left: discovery */}
        <div className="min-w-0 lg:col-span-7">
          <Discover lat={city.lat} lng={city.lng} />
        </div>

        {/* Lower-right: group activity */}
        <div className="lg:col-span-5">
          <GroupActivity />
        </div>
      </div>
    </AppShell>
  );
}
