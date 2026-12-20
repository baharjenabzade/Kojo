import { test } from "node:test";
import assert from "node:assert/strict";
import { groupFit, memberSatisfaction, powerMean } from "./fairness.ts";

const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;

test("power mean runs from the minimum to the average", () => {
  assert.ok(near(powerMean([0.2, 1], 1), 0.6));
  assert.ok(near(powerMean([0.5, 0.5, 0.5], -0.5), 0.5), "equal scores give that score at any exponent");
  assert.equal(powerMean([0.2, 1], -Infinity), 0.2);
  assert.ok(powerMean([0.2, 1], -0.5) < powerMean([0.2, 1], 0) && powerMean([0.2, 1], 0) < 0.6, "lower exponent leans to the low score");
  assert.equal(powerMean([0, 1], -0.5), 0, "a zero vetoes when the exponent is not positive");
  assert.ok(near(powerMean([0, 1], 1, [1, 3]), 0.75), "weights are normalised");
  assert.equal(powerMean([], 1), 0);
});

test("a member is happiest with a nearby place in a category and mood they picked", () => {
  const m = { interests: ["cafe"], atmosphere: ["cozy"], distanceKm: 4 };
  const cafe = memberSatisfaction(m, { category: "cafe", distanceKm: 0.4, moods: ["cozy"] });
  const bar = memberSatisfaction(m, { category: "entertainment", distanceKm: 0.4, moods: ["lively"] });
  const far = memberSatisfaction(m, { category: "cafe", distanceKm: 3.9, moods: ["cozy"] });
  assert.ok(cafe > far && far > bar);
  assert.ok(near(memberSatisfaction({}, { category: "cafe", distanceKm: 0, moods: [] }), 0.55 * 0.6 + 0.25 * 0.6 + 0.2 * 1), "no answers score as neutral");
});

test("a place one member dislikes scores below one everyone finds fine", () => {
  const group = [
    { interests: ["cafe"], distanceKm: 3 },
    { interests: ["cafe"], distanceKm: 3 },
    { interests: ["culture"], distanceKm: 3 },
  ];
  const onlyTwo = groupFit(group, { category: "cafe", distanceKm: 0.5, moods: [] });
  const average = (group.map((m) => memberSatisfaction(m, { category: "cafe", distanceKm: 0.5, moods: [] })).reduce((a, b) => a + b, 0)) / 3;
  assert.ok(onlyTwo.fair < average, "the unhappy member pulls the fair score below the plain average");
  assert.ok(onlyTwo.leastHappy < onlyTwo.fair);
});

test("what a member marks as mattering most changes which place they prefer", () => {
  const nearCulture = { category: "culture", distanceKm: 0.2, moods: [] };
  const farCafe = { category: "cafe", distanceKm: 4.5, moods: [] };
  const m = { interests: ["cafe"], distanceKm: 5 };
  assert.ok(memberSatisfaction(m, farCafe) > memberSatisfaction(m, nearCulture), "by default the picked kind of place wins");
  const nearFirst = { ...m, priorities: ["near"] };
  assert.ok(memberSatisfaction(nearFirst, nearCulture) > memberSatisfaction(nearFirst, farCafe), "a short trip wins when it matters most");
  const openFirst = { ...m, priorities: ["open"] };
  assert.ok(memberSatisfaction(openFirst, { ...farCafe, open: true }) > memberSatisfaction(openFirst, farCafe), "listed open beats unknown hours");
  assert.equal(memberSatisfaction(m, { ...farCafe, open: true }), memberSatisfaction(m, farCafe), "opening hours count only when asked for");
});
