import { test } from "node:test";
import assert from "node:assert/strict";
import { relevance, toCsv, type LogRow } from "./feedback.ts";

const row = (o: Partial<LogRow>): LogRow => ({
  adventure_id: 1, run: 100, place_id: "node/1", shown_rank: 0, pool_rank: 0, used_ai: 1,
  features: JSON.stringify({ interest: 2, near: 0.5 }), likes: 0, passes: 3, won: 0, went: null, answers: null, avg_rating: null, ...o,
});

test("relevance grades outcomes from passed to went-and-loved", () => {
  assert.equal(relevance(row({ likes: 0 })), 0);
  assert.equal(relevance(row({ likes: 2 })), 1);
  assert.equal(relevance(row({ likes: 2, won: 1 })), 2);
  assert.equal(relevance(row({ likes: 2, won: 1, went: 0, answers: 2 })), 2);
  assert.equal(relevance(row({ likes: 2, won: 1, went: 1, answers: 2, avg_rating: 3 })), 3);
  assert.equal(relevance(row({ likes: 2, won: 1, went: 2, answers: 2, avg_rating: 4.5 })), 4);
});

test("csv skips unfinished votes and gives each factor a column", () => {
  const csv = toCsv([
    row({ place_id: "node/1", likes: 1, passes: 1 }),
    row({ place_id: "node/2", likes: null, passes: null }),
    row({ place_id: "way/3", features: JSON.stringify({ interest: 0, taste: -0.5, category: "cafe, bar" }), likes: 0, passes: 2 }),
  ]);
  const [head, ...lines] = csv.trim().split("\n");
  const cols = head.split(",");
  assert.equal(lines.length, 2);
  for (const k of ["category", "interest", "near", "taste", "like_share", "relevance"]) assert.ok(cols.includes(k), k);
  assert.ok(lines[0].includes(",0.5,"), "like share of 1 like out of 2 votes");
  assert.ok(lines[1].includes('"cafe, bar"'), "commas inside a value are quoted");
});
