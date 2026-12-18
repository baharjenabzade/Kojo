import assert from "node:assert/strict";
import { test } from "node:test";
import { searchArea } from "./area.ts";

test("nearby searches share one area", () => {
  assert.equal(searchArea(29.6160, 52.5440, 2).key, searchArea(29.6170, 52.5435, 2).key);
  assert.notEqual(searchArea(29.6167, 52.5428, 2).key, searchArea(29.63, 52.5428, 2).key);
});

test("small areas fetch every category, so filters reuse the cache", () => {
  assert.equal(searchArea(35.7, 51.4, 3, ["cafe"]).key, searchArea(35.7, 51.4, 3).key);
  assert.deepEqual(searchArea(35.7, 51.4, 10, ["park" as never, "cafe"]).ids, ["cafe", "park"]);
});

test("the padded radius covers the asked-for circle", () => {
  const a = searchArea(35.70249, 51.40249, 2);
  // Worst-case snap shift is half a cell on each axis.
  const shiftKm = Math.hypot(0.0025 * 111, 0.0025 * 111 * Math.cos((35.7 * Math.PI) / 180));
  assert.ok(a.radiusM / 1000 >= 2 + shiftKm);
});

test("smaller radii reuse the step above", () => {
  assert.equal(searchArea(35.7, 51.4, 1).key, searchArea(35.7, 51.4, 2).key);
  assert.equal(searchArea(35.7, 51.4, 3).key, searchArea(35.7, 51.4, 5).key);
  assert.notEqual(searchArea(35.7, 51.4, 2).key, searchArea(35.7, 51.4, 3).key);
});
