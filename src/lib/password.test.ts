import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "./password.ts";

test("a hashed password verifies; a wrong one or a broken hash does not", async () => {
  const h = await hashPassword("correct horse");
  assert.match(h, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(await verifyPassword("correct horse", h), true);
  assert.equal(await verifyPassword("correct hors", h), false);
  assert.equal(await verifyPassword("x", null), false);
  assert.equal(await verifyPassword("x", "plain"), false);
});

test("the same password hashes differently each time", async () => {
  assert.notEqual(await hashPassword("same"), await hashPassword("same"));
});
