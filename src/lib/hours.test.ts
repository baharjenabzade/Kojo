import { test } from "node:test";
import assert from "node:assert/strict";
import { isOpenAt, withoutHolidays } from "./hours.ts";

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
