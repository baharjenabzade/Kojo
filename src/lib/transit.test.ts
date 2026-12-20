import { test } from "node:test";
import assert from "node:assert/strict";
import { gettingThere, type Stop } from "./transit.ts";

const stops: Stop[] = [
  { kind: "metro", lat: 35.8040, lng: 51.4270, fa: "تجریش", en: "Tajrish" },
  { kind: "metro", lat: 35.7900, lng: 51.4270, fa: "قیطریه", en: "Gheytarieh" },
  { kind: "exit", lat: 35.8030, lng: 51.4270, fa: "جنوبی", en: "South" },
  { kind: "exit", lat: 35.7910, lng: 51.4270, fa: "شمالی", en: "North" },
  { kind: "brt", lat: 35.7000, lng: 51.4000, fa: "امام حسین", en: "Emam Hoseyn", line: "1" },
];

test("nearest metro, its exit, rounded to 50 m; far BRT left out", () => {
  const g = gettingThere({ lat: 35.8013, lng: 51.4270 }, stops); // about 300 m south of Tajrish
  assert.equal(g.metro?.stop.en, "Tajrish");
  assert.equal(g.metro?.m, 300);
  assert.equal(g.exit?.en, "South");
  assert.equal(g.brt, undefined);
});

test("nothing near: no notes", () => {
  const g = gettingThere({ lat: 35.6, lng: 51.2 }, stops);
  assert.deepEqual(g, { metro: undefined, brt: undefined, exit: undefined });
});

test("the real station file loads and has Tehran metro stations", () => {
  const g = gettingThere({ lat: 35.8045, lng: 51.4275 }); // Tajrish square
  assert.ok(g.metro, "a metro station near Tajrish");
  assert.ok(g.metro.m < 600);
});

test("Shiraz metro stations are in the file too", () => {
  const g = gettingThere({ lat: 29.6845, lng: 52.4690 }); // between Doctor Shari'ati and Mirza-ye Shirazi
  assert.ok(g.metro && ["Doctor Shari'ati", "Mirza-ye Shirazi"].includes(g.metro.stop.en!));
});
