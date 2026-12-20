// Solar Hijri (Shamsi) month grids from the browser's own Persian calendar, so no date library is needed.
const PARTS = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", month: "numeric", day: "numeric" });

export function jalali(d: Date) {
  const o = { year: 0, month: 0, day: 0 };
  for (const p of PARTS.formatToParts(d)) if (p.type === "year" || p.type === "month" || p.type === "day") o[p.type] = Number(p.value);
  return o;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The days of the Shamsi month that holds d, and how many blanks come before day 1 in a Saturday-first week. */
export function monthGrid(d: Date) {
  const j = jalali(d);
  const first = addDays(d, 1 - j.day);
  const days: Date[] = [];
  for (let x = first; jalali(x).month === j.month; x = addDays(x, 1)) days.push(x);
  return { days, lead: (first.getDay() + 1) % 7, prev: addDays(first, -1), next: addDays(days[days.length - 1], 1) };
}
