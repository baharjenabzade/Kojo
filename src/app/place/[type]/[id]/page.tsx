import Link from "next/link";
import { notFound } from "next/navigation";
import { Accessibility, ArrowLeft, Clock, ExternalLink, Globe, Leaf, MapPin, Navigation, Phone, TrainFront, Users } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { AddToAdventure } from "@/components/AddToAdventure";
import { MiniMap } from "@/components/MiniMap";
import { PlaceArt } from "@/components/PlaceArt";
import { PlaceCard } from "@/components/PlaceCard";
import { SaveButton } from "@/components/SaveButton";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { iranNow, isOpenAt, weekHours, type DayHours } from "@/lib/hours";
import { getPlace, searchPlaces } from "@/lib/osm";
import { groupPicks } from "@/lib/adventure";
import { gettingThere } from "@/lib/transit";
import { cuisineLabel, kindLabel, localeOf, placeName } from "@/lib/i18n";
import { getT } from "@/lib/lang";

type Props = { params: Promise<{ type: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { type, id } = await params;
  const t = await getT();
  const p = await getPlace(`${type}/${id}`).catch(() => null);
  return { title: p ? placeName(p, t.lang) : t("Place") };
}

function Row({ icon: I, label, children }: { icon: typeof Clock; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-3.5">
      <I className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-[13px] font-semibold text-ink-soft">{label}</dt>
        <dd className="mt-0.5 break-words text-[15.5px] text-ink">{children}</dd>
      </div>
    </div>
  );
}

/** Hours for one day as text: "09:00 to 19:00", "Open 24 hours" or "Closed". */
function dayText(d: DayHours, t: Awaited<ReturnType<typeof getT>>) {
  const time = (x: Date) => x.toLocaleTimeString(localeOf(t.lang), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  if (d.allDay) return t("Open 24 hours");
  if (!d.spans.length) return t("Closed");
  return d.spans.map((s) => t("{from} to {to}", { from: time(s.from), to: time(s.to) })).join(t.lang === "fa" ? "، " : ", ");
}

export default async function PlacePage({ params }: Props) {
  const { type, id } = await params;
  const t = await getT();
  let place;
  try {
    place = await getPlace(`${type}/${id}`);
  } catch (e) {
    return (
      <AppShell>
        <div className="sheet p-8">
          <h1 className="display text-[32px] font-semibold text-pine">{t("Couldn't load this place")}</h1>
          <p className="mt-2 text-ink-soft">{(e as Error).message}</p>
          <Link href={`/place/${type}/${id}`} className="btn btn-primary mt-5">{t("Try again")}</Link>
        </div>
      </AppShell>
    );
  }
  if (!place) notFound();
  const now = iranNow();
  // The week starts on Saturday in Farsi and Monday in English.
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() - (t.lang === "fa" ? 6 : 1) + 7) % 7));
  const week = weekHours(place, now, weekStart);
  const today = week?.days.find((d) => d.date.getDate() === now.getDate());
  const weekday = (d: Date) => d.toLocaleDateString(localeOf(t.lang), { weekday: "long" });
  const opensLater = week && !week.open && week.next && week.next.getDate() !== now.getDate()
    ? t("Opens {day} {time}", { day: weekday(week.next), time: week.next.toLocaleTimeString(localeOf(t.lang), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) })
    : null;
  const go = gettingThere(place);
  const stopName = (s: { fa: string; en?: string }) => (t.lang === "fa" ? s.fa : s.en || s.fa);
  // shortcut: a fixed bar of 3 groups, raise it once Kojo has many groups.
  const picks = await groupPicks(place.id).catch(() => null);
  const popular = picks && picks.liked >= 3 ? picks : null;
  const nearby = (await searchPlaces({ lat: place.lat, lng: place.lng, radiusKm: 1, limit: 9 }).catch(() => []))
    .filter((p) => p.id !== place.id)
    .slice(0, 8)
    .map((p) => ({ ...p, openNow: isOpenAt(p, now) }));
  const diet = Object.entries(place.diet).filter(([, v]) => v && v !== "no").map(([k, v]) => (v === "only" ? t("{diet} only", { diet: t(k) }) : t(k)));
  const dest = `${place.lat},${place.lng}`;
  const cat = CATEGORY_BY_ID[place.category];

  // Live status line: "Closes at 23:00, in 2 h 15 min" / "Opens at 12:00, in 40 min" / "Opens Monday 12:00".
  const time = (x: Date) => x.toLocaleTimeString(localeOf(t.lang), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const left = week?.next ? Math.round((+week.next - +now) / 60_000) : null;
  const inTime = (min: number) => {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? (m ? t("{h} h {m} min", { h, m }) : t("{h} h", { h })) : t("{m} min", { m });
  };
  const soon = left != null && week?.next && week.next.getDate() === now.getDate();
  const status = !week ? null
    : week.open ? (soon ? t("Closes at {time}, in {left}", { time: time(week.next!), left: inTime(left!) }) : today?.allDay ? t("Open 24 hours") : null)
    : soon ? t("Opens at {time}, in {left}", { time: time(week.next!), left: inTime(left!) }) : opensLater;
  // Minutes since midnight, for the 24-hour bars.
  const minOf = (d: Date, x: Date) => Math.min(1440, Math.max(0, (+x - +d) / 60_000));
  const pct = (min: number) => `${(min / 14.4).toFixed(2)}%`;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const facts = (week ? 1 : 0) + (go.metro || go.brt ? 1 : 0) + (popular ? 1 : 0);

  return (
    <AppShell>
      <div className="sheet p-3 sm:p-5">
        <Link href="/explore" className="btn btn-quiet mb-2 -ms-1"><ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t("Back to explore")}</Link>

        <section className="pl-rise relative isolate overflow-hidden rounded-[var(--radius-panel)] bg-pine">
          <div className="hero-drift absolute inset-x-0 top-0 -z-10 h-[58%] sm:inset-0 sm:h-auto" aria-hidden={place.image ? undefined : true}>
            <PlaceArt place={place} priority className="h-full w-full" />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-pine/95 via-pine/35 via-45% to-pine/0" aria-hidden="true" />
          <div className="flex min-h-[380px] flex-col justify-end gap-5 p-5 pb-9 sm:min-h-[380px] sm:p-7 sm:pb-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl text-white">
              <p className="pl-rise inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold backdrop-blur-sm" style={{ ["--i" as string]: 1 }}>
                {t(cat.label)} · {kindLabel(place.kind, t.lang)}
              </p>
              <h1 dir="auto" className="pl-rise display mt-3 text-[clamp(2.2rem,5.5vw,4rem)] font-semibold leading-[0.98] text-balance" style={{ ["--i" as string]: 2 }}>
                {placeName(place, t.lang)}
              </h1>
              {place.nameLocal && <p dir="auto" className="pl-rise mt-2 text-[17px] text-white/75" style={{ ["--i" as string]: 3 }}>{t.lang === "fa" ? place.name : place.nameLocal}</p>}
            </div>
            <div className="pl-rise grid gap-2 sm:grid-cols-2 lg:w-[440px] lg:shrink-0 [&_.btn]:whitespace-nowrap" style={{ ["--i" as string]: 4 }}>
              <AddToAdventure placeId={place.id} />
              <SaveButton placeId={place.id} />
            </div>
          </div>
        </section>
        {!place.image && <p className="meta mt-2 text-[13px]">{t("No photo of this place is on record yet, so we show an illustration instead.")}</p>}

        {facts > 0 && (
          <div className={`mt-4 grid gap-3 ${facts === 3 ? "md:grid-cols-3" : facts === 2 ? "md:grid-cols-2" : ""}`}>
            {week && (
              <div className={`pl-rise rounded-[var(--radius-card)] p-4 sm:p-5 ${week.open ? "bg-go/10" : "bg-sage"}`} style={{ ["--i" as string]: 5 }}>
                <p className={`flex items-center gap-2.5 display text-[24px] font-semibold leading-tight ${week.open ? "text-go" : "text-terracotta-deep"}`}>
                  <span className="relative flex h-3 w-3" aria-hidden="true">
                    {week.open && <span className="pl-ping absolute inset-0 rounded-full bg-go" />}
                    <span className={`relative h-3 w-3 rounded-full ${week.open ? "bg-go" : "bg-terracotta"}`} />
                  </span>
                  {week.open ? t("Open now") : t("Closed now")}
                </p>
                {status && <p className="tabular mt-1.5 text-[15px] text-ink">{status}</p>}
                {today && <p className="tabular mt-0.5 text-[13.5px] text-ink-soft">{t("Today: {hours}", { hours: dayText(today, t) })}</p>}
              </div>
            )}
            {(go.metro || go.brt) && (
              <div className="pl-rise rounded-[var(--radius-card)] bg-sky p-4 sm:p-5" style={{ ["--i" as string]: 6 }}>
                <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-soft"><TrainFront className="h-4 w-4" aria-hidden="true" /> {t("Getting there")}</p>
                {go.metro && (
                  <p className="mt-1.5 text-[15px] text-ink">
                    <span className="display tabular text-[24px] font-semibold text-pine">{t("{m} m", { m: go.metro.m })}</span>{" "}
                    {t("to {name} metro", { name: stopName(go.metro.stop) })}
                    {go.exit && <span className="block text-[13.5px] text-ink-soft">{t("{name} exit", { name: stopName(go.exit) })}</span>}
                  </p>
                )}
                {go.brt && (
                  <p className={`text-[14px] text-ink ${go.metro ? "mt-1.5" : "mt-1.5"}`}>
                    {go.brt.stop.line
                      ? t("{m} m to {name} BRT stop (line {line})", { m: go.brt.m, name: stopName(go.brt.stop), line: Number(go.brt.stop.line) })
                      : t("{m} m to {name} BRT stop", { m: go.brt.m, name: stopName(go.brt.stop) })}
                  </p>
                )}
                <p className="meta mt-1.5 text-[12.5px]">{t("Straight-line distance, from map data.")}</p>
              </div>
            )}
            {popular && (
              <div className="pl-rise rounded-[var(--radius-card)] bg-peach/45 p-4 sm:p-5" style={{ ["--i" as string]: 7 }}>
                <p className="flex items-center gap-2 text-[13px] font-semibold text-terracotta-deep"><Users className="h-4 w-4" aria-hidden="true" /> {t("Popular with Kojo groups")}</p>
                <p className="mt-1.5 text-[15px] text-ink">
                  <span className="display tabular text-[24px] font-semibold text-pine">{t("{n} groups", { n: popular.liked })}</span>{" "}
                  {t("liked it")}
                </p>
                {popular.won > 0 && <p className="mt-0.5 text-[13.5px] text-ink-soft">{t("picked {w} times", { w: popular.won })}</p>}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {place.description && <p dir="auto" className="pl-rise mb-4 text-[16.5px] leading-relaxed text-ink" style={{ ["--i" as string]: 8 }}>{place.description}</p>}

            <section aria-labelledby="hours-h" className="pl-rise rounded-[var(--radius-panel)] border border-line p-4 sm:p-5" style={{ ["--i" as string]: 8 }}>
              <h2 id="hours-h" className="flex items-center gap-2 text-[15px] font-semibold text-ink"><Clock className="h-5 w-5 text-forest" aria-hidden="true" /> {t("Opening hours")}</h2>
              {week ? (
                <table className="mt-3 w-full border-separate border-spacing-y-2 text-[14.5px]">
                  <caption className="sr-only">{t("Weekly opening hours")}</caption>
                  <tbody>
                    {week.days.map((d, i) => {
                      const isToday = d === today;
                      const bars = d.allDay ? [[0, 1440]] : d.spans.map((s) => [minOf(d.date, s.from), minOf(d.date, s.to)]);
                      return (
                        <tr key={+d.date} className={isToday ? "font-semibold text-forest-deep" : ""} aria-current={isToday ? "date" : undefined}>
                          <th scope="row" className="w-0 whitespace-nowrap pe-3 text-start font-[inherit]">{weekday(d.date)}</th>
                          <td className="w-full align-middle">
                            <div className="relative h-2.5 rounded-full bg-sand" aria-hidden="true">
                              {bars.map(([a, b2], j) => (
                                <span key={j} className={`pl-bar absolute inset-y-0 rounded-full ${isToday ? "bg-forest" : "bg-forest/40"}`} style={{ insetInlineStart: pct(a), width: pct(b2 - a), ["--i" as string]: i }} />
                              ))}
                              {isToday && <span className="pl-now absolute -inset-y-1.5 w-[3px] -translate-x-1/2 rounded-full bg-pine rtl:translate-x-1/2" style={{ insetInlineStart: pct(nowMin) }} />}
                            </div>
                          </td>
                          <td className={`tabular whitespace-nowrap ps-3 text-end text-[13.5px] ${!d.allDay && !d.spans.length ? "text-ink-soft" : ""}`}>{dayText(d, t)}</td>
                        </tr>
                      );
                    })}
                    <tr aria-hidden="true">
                      <td />
                      <td>
                        <div className="relative h-4 text-[11px] text-ink-soft tabular">
                          {[0, 6, 12, 18, 24].map((h) => (
                            <span key={h} className="absolute top-0 -translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: pct(h * 60) }}>{t("{h}", { h })}</span>
                          ))}
                        </div>
                      </td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              ) : place.openingHours ? (
                <p dir="ltr" className="mt-2 whitespace-pre-line text-start text-[15px]">{place.openingHours.split(/;\s*/).join("\n")}</p>
              ) : (
                <p className="mt-2 text-[15px] text-ink-soft">{t("Not listed. Check with the place before you go.")}</p>
              )}
            </section>

            <dl className="pl-rise mt-3 divide-y divide-line" style={{ ["--i" as string]: 9 }}>
              <Row icon={MapPin} label={t("Address")}>
                {place.address ? <span dir="auto">{place.address}</span> : t("Not listed on the map")}
                <a href="#map" className="mt-1 block w-fit text-[14px] font-semibold text-forest-deep underline lg:hidden">{t("View on map")}</a>
              </Row>
              {place.cuisine && <Row icon={Leaf} label={t("Cuisine")}><span className="capitalize">{cuisineLabel(place.cuisine, t.lang)}</span></Row>}
              {diet.length > 0 && <Row icon={Leaf} label={t("Dietary options listed")}><span className="capitalize">{diet.join(t.lang === "fa" ? "، " : ", ")}</span></Row>}
              {place.wheelchair && <Row icon={Accessibility} label={t("Wheelchair access")}><span className="capitalize">{t(place.wheelchair)}</span></Row>}
              {place.website && (
                <Row icon={Globe} label={t("Website")}>
                  <a dir="ltr" href={place.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest-deep underline">{place.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>
                </Row>
              )}
              {place.phone && <Row icon={Phone} label={t("Phone")}><a dir="ltr" href={`tel:${place.phone.replace(/\s/g, "")}`} className="font-semibold text-forest-deep underline tabular">{place.phone}</a></Row>}
            </dl>
          </div>

          <aside className="lg:col-span-5">
            <div className="pl-rise lg:sticky lg:top-24" style={{ ["--i" as string]: 9 }}>
              <div id="map" className="h-72 scroll-mt-24 overflow-hidden rounded-[var(--radius-panel)] border border-line lg:h-[420px]">
                <MiniMap place={place} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className="btn btn-pine" href={`https://www.google.com/maps/dir/?api=1&destination=${dest}`} target="_blank" rel="noopener noreferrer">
                  <Navigation className="h-4 w-4 text-peach" aria-hidden="true" /> {t("Directions")}
                </a>
                <a className="btn btn-ghost" href={`https://www.openstreetmap.org/${place.id}`} target="_blank" rel="noopener noreferrer">
                  {t("View on OpenStreetMap")} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <p className="meta mt-3 text-[13px]">{t("Details from OpenStreetMap contributors. Ratings and prices aren't part of open map data, so we don't show any.")}</p>
            </div>
          </aside>
        </div>

        {nearby.length > 0 && (
          <section aria-labelledby="nearby-h" className="mt-8 border-t border-line pt-6">
            <h2 id="nearby-h" className="display text-[24px] font-semibold text-pine">{t("Nearby")}</h2>
            <p className="meta mt-0.5 text-[14px]">{t("Places within a kilometre, closest first.")}</p>
            <ul className="-mx-1 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
              {nearby.map((p) => (
                <li key={p.id} className="w-[230px] shrink-0 snap-start sm:w-[250px]"><PlaceCard p={p} compact /></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AppShell>
  );
}
