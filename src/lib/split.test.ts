import { test } from "node:test";
import assert from "node:assert/strict";
import { split } from "./split.ts";

test("one payer: everyone else pays them back their share", () => {
  const r = split(["a", "b", "c"], [{ payer: "a", amount: 300_000 }]);
  assert.deepEqual(r.share, { a: 100_000, b: 100_000, c: 100_000 });
  assert.deepEqual(r.transfers, [
    { from: "b", to: "a", amount: 100_000 },
    { from: "c", to: "a", amount: 100_000 },
  ]);
});

test("remainders go to the first members and shares add up to the total", () => {
  const r = split(["a", "b", "c"], [{ payer: "b", amount: 100 }]);
  assert.deepEqual(r.share, { a: 34, b: 33, c: 33 });
  assert.equal(Object.values(r.share).reduce((s, x) => s + x, 0), 100);
});

test("several payers settle with transfers that zero every balance", () => {
  const ids = ["a", "b", "c", "d"];
  const r = split(ids, [
    { payer: "a", amount: 400 },
    { payer: "b", amount: 200 },
    { payer: "c", amount: 50 },
  ]);
  const after = { ...r.balance };
  for (const t of r.transfers) {
    after[t.from] += t.amount;
    after[t.to] -= t.amount;
  }
  assert.deepEqual(Object.values(after), [0, 0, 0, 0]);
  assert.ok(r.transfers.length <= ids.length - 1);
});

test("no expenses, no transfers; unknown payers are ignored", () => {
  assert.deepEqual(split(["a", "b"], []).transfers, []);
  assert.equal(split(["a"], [{ payer: "zzz", amount: 10 }]).paid.a, 0);
});
