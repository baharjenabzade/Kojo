import { batch, db } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { clientIp, limit, MINUTE, HOUR } from "./limit";
import { currentUser, endSession, ensureUser, startSession, type User } from "./session";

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
  await limit(`signup:${await clientIp()}`, 10, HOUR);
  if (await db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw new Error("There's already an account with that email. Sign in instead.");
  let user = await ensureUser(typeof name === "string" ? name : undefined);
  // A device already signed in to another account starts a fresh one rather than overwriting it.
  if (((await db.prepare("SELECT email FROM users WHERE id = ?").get(user.id)) as { email: string | null }).email) {
    await endSession();
    user = await ensureUser(typeof name === "string" ? name : undefined);
  }
  await db.prepare("UPDATE users SET email = ?, pass_hash = ? WHERE id = ?").run(email, await hashPassword(password as string), user.id);
  return { ...user, email };
}

export async function signIn(emailIn: unknown, password: unknown): Promise<User> {
  const email = cleanEmail(emailIn);
  // Counts every try, not only failed ones: simpler, and 10 in 15 minutes is plenty for a person.
  const tooMany = "Too many tries. Wait 15 minutes and try again.";
  await limit(`signin:${email}`, 10, 15 * MINUTE, tooMany);
  await limit(`signin-ip:${await clientIp()}`, 30, 15 * MINUTE, tooMany);
  const row = (await db.prepare("SELECT id, name, hue, email, pass_hash FROM users WHERE email = ?").get(email)) as (User & { pass_hash: string }) | undefined;
  if (!row || typeof password !== "string" || !(await verifyPassword(password, row.pass_hash))) throw new Error("That email or password is wrong.");
  const guest = await currentUser();
  if (guest && !guest.email && guest.id !== row.id) await mergeGuest(guest.id, row.id);
  await endSession();
  await startSession(row.id);
  return { id: row.id, name: row.name, hue: row.hue, email: row.email };
}

export async function signOut() {
  await endSession();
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
    db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(from),
    db.prepare("DELETE FROM users WHERE id = ?").bind(from),
  ]);
}
