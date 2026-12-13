import { test } from "node:test";
import assert from "node:assert/strict";
import { tally } from "./tally.ts";

const ids = ["a", "b", "c"];

test("single most-liked place wins", () => {
  const r = tally(ids, [
    { placeId: "a", value: 1 },
    { placeId: "b", value: 1 },
    { placeId: "b", value: 1 },
    { placeId: "c", value: -1 },
  ]);
  assert.deepEqual(r, { kind: "winner", winner: "b", counts: { a: 1, b: 2, c: 0 } });
});

test("equal top counts produce a tie in shortlist order", () => {
  const r = tally(ids, [
    { placeId: "c", value: 1 },
    { placeId: "a", value: 1 },
  ]);
  assert.equal(r.kind, "tie");
  assert.deepEqual(r.kind === "tie" && r.tied, ["a", "c"]);
});

test("no likes means no winner; unknown ids ignored", () => {
  const r = tally(ids, [{ placeId: "a", value: -1 }, { placeId: "zzz", value: 1 }]);
  assert.equal(r.kind, "none");
});
