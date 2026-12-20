import { test } from "node:test";
import assert from "node:assert/strict";
import { iranNow, isOpenAt, weekHours, withoutHolidays } from "./hours.ts";

test("holiday rules are dropped, other days kept", () => {
  assert.equal(withoutHolidays("Mo-Su,PH 09:00-21:00"), "Mo-Su 09:00-21:00");
  assert.equal(withoutHolidays("Mo-Fr 08:00-17:00; PH off"), "Mo-Fr 08:00-17:00");
  assert.equal(withoutHolidays("PH off; Sa-Th 10:00-22:00"), "Sa-Th 10:00-22:00");
  assert.equal(withoutHolidays("24/7"), "24/7");
});

test("a PH rule no longer logs errors and still answers", () => {
  const errors: unknown[] = [];
  const orig = console.error;
  console.error = (...a: unknown[]) => errors.push(a);
  try {
    const p = { openingHours: "Mo-Su,PH 09:00-21:00", lat: 35.7, lng: 51.4 };
    assert.equal(isOpenAt(p, new Date(2026, 11, 21, 10, 0)), true);
    assert.equal(isOpenAt(p, new Date(2026, 11, 21, 23, 0)), false);
  } finally {
    console.error = orig;
  }
  assert.equal(errors.length, 0);
});

test("a week of hours: plain days, closed days, late nights and 24/7", () => {
  const at = { lat: 35.7, lng: 51.4 };
  const sat = new Date(2026, 11, 19); // a Saturday
  const w = weekHours({ ...at, openingHours: "Sa-Th 09:00-19:00; Fr off" }, new Date(2026, 11, 19, 10, 0), sat)!;
  assert.equal(w.open, true);
  assert.equal(w.next?.getHours(), 19);
  assert.equal(w.days.length, 7);
  assert.deepEqual(w.days[0].spans.map((s) => [s.from.getHours(), s.to.getHours()]), [[9, 19]]);
  assert.equal(w.days[6].spans.length, 0); // Friday closed

  const late = weekHours({ ...at, openingHours: "Mo-Su 18:00-02:00" }, new Date(2026, 11, 19, 1, 0), sat)!;
  assert.equal(late.open, true);
  assert.deepEqual(late.days[1].spans.map((s) => [s.from.getHours(), s.to.getHours()]), [[18, 2]]); // the 00:00-02:00 tail isn't its own span

  const always = weekHours({ ...at, openingHours: "24/7" }, new Date(2026, 11, 19, 3, 0), sat)!;
  assert.ok(always.days.every((d) => d.allDay));

  assert.equal(weekHours({ ...at, openingHours: "call us" }, new Date(), sat), undefined);
});

test("Iran wall clock ignores the server time zone", () => {
  const d = iranNow(new Date(Date.UTC(2026, 11, 19, 20, 45)));
  assert.deepEqual([d.getDate(), d.getHours(), d.getMinutes()], [20, 0, 15]);
});
