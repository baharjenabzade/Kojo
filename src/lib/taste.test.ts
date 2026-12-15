import { test } from "node:test";
import assert from "node:assert/strict";
import { tasteFrom, tasteHighlights } from "./taste.ts";

test("likes and saves raise a category, passes lower it", () => {
  const t = tasteFrom([
    { category: "cafe", value: 1, n: 6 },
    { category: "cafe", value: 2, n: 2 },
    { category: "cafe", value: -1, n: 1 },
    { category: "games", value: -1, n: 5 },
  ]);
  assert.equal(t.history, 14);
  assert.ok(t.byCategory.cafe > 0.5);
  assert.ok(t.byCategory.games < -0.5);
  assert.deepEqual(tasteHighlights(t), { likes: ["cafe"], dislikes: ["games"] });
});

test("a single swipe stays a weak signal; empty input is neutral", () => {
  assert.ok(tasteFrom([{ category: "culture", value: 1, n: 1 }]).byCategory.culture <= 0.25);
  assert.deepEqual(tasteFrom([{ category: null, value: 1, n: 3 }]), { byCategory: {}, history: 0 });
});
