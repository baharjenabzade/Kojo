import { test } from "node:test";
import assert from "node:assert/strict";
import { addExploration } from "./explore.ts";

const pick = (id: string, category: string) => ({ place: { id, category } });

test("the last unpinned pick gives way to a kind nobody asked for", () => {
  const chosen = [pick("a", "cafe"), pick("b", "cafe"), pick("pin", "cafe")];
  const id = addExploration(chosen, [pick("m", "culture")], new Set(["cafe"]), new Set(["pin"]));
  assert.equal(id, "m");
  assert.deepEqual(chosen.map((c) => c.place.id), ["a", "m", "pin"], "pinned places stay");
});

test("no swap when the list already has variety, nobody answered, or nothing else is near", () => {
  const varied = [pick("a", "cafe"), pick("g", "gems")];
  assert.equal(addExploration(varied, [pick("m", "culture")], new Set(["cafe"]), new Set()), null);
  assert.equal(addExploration([pick("a", "cafe")], [pick("m", "culture")], new Set(), new Set()), null);
  assert.equal(addExploration([pick("a", "cafe")], [], new Set(["cafe"]), new Set()), null);
  assert.equal(addExploration([pick("p", "cafe")], [pick("m", "culture")], new Set(["cafe"]), new Set(["p"])), null);
});
