import { test } from "node:test";
import assert from "node:assert/strict";
import { isoOf, jalali, monthGrid } from "./shamsi.ts";

test("Gregorian to Shamsi", () => {
  assert.deepEqual(jalali(new Date(2026, 2, 21)), { year: 1405, month: 1, day: 1 }); // Nowruz 1405
  assert.deepEqual(jalali(new Date(2026, 11, 20)), { year: 1405, month: 9, day: 29 });
});

test("a Shamsi month grid", () => {
  const g = monthGrid(new Date(2026, 2, 25)); // Farvardin 1405: 31 days, starts Saturday 21 March 2026
  assert.equal(g.days.length, 31);
  assert.equal(isoOf(g.days[0]), "2026-03-21");
  assert.equal(g.lead, 0);
  assert.equal(monthGrid(new Date(2026, 11, 20)).days.length, 30); // Azar has 30 days
  assert.deepEqual(jalali(g.next), { year: 1405, month: 2, day: 1 });
  assert.deepEqual(jalali(g.prev), { year: 1404, month: 12, day: 29 });
});
