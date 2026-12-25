import { cookies } from "next/headers";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { db } from "./db";

/** email is set once the person has made an account; guests have none. */
export type User = { id: string; name: string; hue: number; email?: string | null };

export const COOKIE = "kojo_uid";
export const cookieOptions = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 } as const;

/**
 * The user id was the sign-in secret in older cookies, so it never leaves the server.
 * Pages and APIs show this one-way stand-in instead: stable per person, useless as a cookie.
 */
export const publicId = (id: string) => createHash("sha256").update(`kojo:${id}`).digest("base64url").slice(0, 16);
export const publicUser = <U extends User | null>(u: U): U => (u ? { ...u, id: publicId(u.id) } : u);

const SESSION_MS = cookieOptions.maxAge * 1000;
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

/** Sign this device in as `userId` with a fresh random token. Route handlers only (sets a cookie). */
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(hashToken(token), userId, Date.now());
  await db.prepare("UPDATE users SET session_only = 1 WHERE id = ?").run(userId);
  (await cookies()).set(COOKIE, token, cookieOptions);
}

/** Sign this device out: the token stops working on the server too, not just in this browser. */
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.prepare("DELETE FROM sessions WHERE token = ?").run(hashToken(token));
  jar.delete(COOKIE);
}

async function lookup(): Promise<{ user: User; legacy: boolean } | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = (await db
    .prepare("SELECT u.id, u.name, u.hue, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.created_at > ?")
    .get(hashToken(token), Date.now() - SESSION_MS)) as User | undefined;
  if (user) return { user, legacy: false };
  // shortcut: cookies from before sessions held the user id itself; accepted until that user gets a session, drop once old cookies have expired (2027-12).
  const old = (await db.prepare("SELECT id, name, hue, email FROM users WHERE id = ? AND session_only IS NULL").get(token)) as User | undefined;
  return old ? { user: old, legacy: true } : null;
}

/** Read the device user without creating one (safe in server components). */
export async function currentUser(): Promise<User | null> {
  return (await lookup())?.user ?? null;
}

/** Get or create the device user. Only call from route handlers / server actions (sets a cookie). */
export async function ensureUser(name?: string): Promise<User> {
  const found = await lookup();
  let user = found?.user;
  if (!user) {
    user = { id: randomUUID(), name: "", hue: Math.floor(Math.random() * 360) };
    await db.prepare("INSERT INTO users (id, name, hue, created_at) VALUES (?, ?, ?, ?)").run(user.id, "", user.hue, Date.now());
    await startSession(user.id);
  } else if (found?.legacy) {
    await startSession(user.id); // swap the old id cookie for a token
  }
  const clean = name?.trim().slice(0, 24);
  if (clean && clean !== user.name) {
    await db.prepare("UPDATE users SET name = ? WHERE id = ?").run(clean, user.id);
    user.name = clean;
  }
  return user;
}
