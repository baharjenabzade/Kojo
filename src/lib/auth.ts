import { cookies } from "next/headers";
import { batch, db } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { COOKIE, cookieOptions, currentUser, ensureUser, type User } from "./session";

const cleanEmail = (e: unknown) => String(e ?? "").trim().toLowerCase().slice(0, 120);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function check(email: string, password: unknown) {
  if (!EMAIL.test(email)) throw new Error("Enter a valid email address.");
  if (typeof password !== "string" || password.length < 8) throw new Error("Use a password of at least 8 characters.");
  if (password.length > 200) throw new Error("That password is too long.");
}

/** Turn this device's guest into an account, so its groups, saves and taste come along. */
export async function signUp(emailIn: unknown, password: unknown, name: unknown): Promise<User> {
  const email = cleanEmail(emailIn);
  check(email, password);
  if (await db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw new Error("There's already an account with that email. Sign in instead.");
  let user = await ensureUser(typeof name === "string" ? name : undefined);
  // A device already signed in to another account starts a fresh one rather than overwriting it.
  if (((await db.prepare("SELECT email FROM users WHERE id = ?").get(user.id)) as { email: string | null }).email) {
    (await cookies()).delete(COOKIE);
    user = await ensureUser(typeof name === "string" ? name : undefined);
  }
  await db.prepare("UPDATE users SET email = ?, pass_hash = ? WHERE id = ?").run(email, await hashPassword(password as string), user.id);
  return { ...user, email };
}

// shortcut: per-instance memory, so limits reset on deploy and aren't shared across serverless instances; move to the DB if abuse shows up.
const fails = new Map<string, { n: number; until: number }>();
const WINDOW = 15 * 60_000;

export async function signIn(emailIn: unknown, password: unknown): Promise<User> {
  const email = cleanEmail(emailIn);
  const f = fails.get(email);
  if (f && f.n >= 5 && f.until > Date.now()) throw new Error("Too many tries. Wait 15 minutes and try again.");
  const row = (await db.prepare("SELECT id, name, hue, email, pass_hash FROM users WHERE email = ?").get(email)) as (User & { pass_hash: string }) | undefined;
  if (!row || typeof password !== "string" || !(await verifyPassword(password, row.pass_hash))) {
    fails.set(email, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + WINDOW });
    throw new Error("That email or password is wrong.");
  }
  fails.delete(email);
  const guest = await currentUser();
  if (guest && !guest.email && guest.id !== row.id) await mergeGuest(guest.id, row.id);
  (await cookies()).set(COOKIE, row.id, cookieOptions);
  return { id: row.id, name: row.name, hue: row.hue, email: row.email };
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

/** Move what a guest did on this device into the account they just signed in to. */
async function mergeGuest(from: string, to: string) {
  const move = (table: string, col = "user_id") => [
    db.prepare(`UPDATE OR IGNORE ${table} SET ${col} = ? WHERE ${col} = ?`).bind(to, from),
    db.prepare(`DELETE FROM ${table} WHERE ${col} = ?`).bind(from), // rows the account already had (same group, same place)
  ];
  await batch([
    ...move("members"), ...move("saved"), ...move("votes"), ...move("reactions"),
    db.prepare("UPDATE adventures SET host_id = ? WHERE host_id = ?").bind(to, from),
    ...["pins", "events", "expenses", "messages"].map((tb) => db.prepare(`UPDATE ${tb} SET user_id = ? WHERE user_id = ?`).bind(to, from)),
    db.prepare("DELETE FROM users WHERE id = ?").bind(from),
  ]);
}
