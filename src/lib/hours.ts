import OpeningHours from "opening_hours";

/** true / false when OSM opening_hours is parseable, undefined when unknown. */
export function isOpenAt(p: { openingHours?: string; lat: number; lng: number }, at: Date): boolean | undefined {
  return parse(p)?.getState(at);
}

type HoursOf = { openingHours?: string; lat: number; lng: number };

function parse(p: HoursOf) {
  if (!p.openingHours) return undefined;
  try {
    return new OpeningHours(withoutHolidays(p.openingHours), { lat: p.lat, lon: p.lng, address: { country_code: "ir", state: "" } } as unknown as ConstructorParameters<typeof OpeningHours>[1]);
  } catch {
    return undefined;
  }
}

/** Now as Iran wall-clock time in a plain local Date: the hours library reads local fields, and servers run in UTC. */
export function iranNow(d = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tehran", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return new Date(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
}

export type Span = { from: Date; to: Date };
export type DayHours = { date: Date; allDay: boolean; spans: Span[] };
export type Week = { open: boolean; next?: Date; days: DayHours[] };

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * Open state now, when it next changes, and each day's opening spans for the 7 days from weekStart.
 * A span that runs past midnight stays on the day it started; undefined when the hours can't be read.
 */
export function weekHours(p: HoursOf, now: Date, weekStart: Date): Week | undefined {
  const oh = parse(p);
  if (!oh) return undefined;
  const days: DayHours[] = [];
  for (let i = 0; i < 7; i++) {
    const ds = addDays(startOfDay(weekStart), i);
    const de = addDays(ds, 1);
    const carried = oh.getState(new Date(+ds - 60_000));
    const spans: Span[] = [];
    let allDay = false;
    for (const [from, to] of oh.getOpenIntervals(ds, new Date(+de + DAY / 2))) {
      if (+from >= +de) break;
      if (+to - +from >= DAY - 60_000 && +from <= +ds) { allDay = true; break; }
      if (+from === +ds && carried) continue; // the tail of yesterday's late span
      spans.push({ from, to });
    }
    days.push({ date: ds, allDay, spans: allDay ? [] : spans });
  }
  return { open: oh.getState(now), next: oh.getNextChange(now, new Date(+now + 8 * DAY)), days };
}

/** The library has no Iranian holiday calendar and logs an error for every PH rule, so holiday parts are dropped; other days are unchanged. */
export function withoutHolidays(v: string) {
  const rules = v.split(";").map((r) => r.replace(/,\s*PH\b/g, "").trim()).filter((r) => r && !/^PH\b/.test(r));
  return rules.join("; ") || v;
}
