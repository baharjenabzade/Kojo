import { cookies } from "next/headers";
import { createHash, randomUUID } from "node:crypto";
import { db } from "./db";

/** email is set once the person has made an account; guests have none. */
export type User = { id: string; name: string; hue: number; email?: string | null };

export const COOKIE = "kojo_uid";
export const cookieOptions = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 } as const;

/**
 * The id in the cookie is the sign-in secret, so it never leaves the server.
 * Pages and APIs show this one-way stand-in instead: stable per person, useless as a cookie.
 */
export const publicId = (id: string) => createHash("sha256").update(`kojo:${id}`).digest("base64url").slice(0, 16);
export const publicUser = <U extends User | null>(u: U): U => (u ? { ...u, id: publicId(u.id) } : u);

/** Read the device user without creating one (safe in server components). */
export async function currentUser(): Promise<User | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return null;
  return ((await db.prepare("SELECT id, name, hue, email FROM users WHERE id = ?").get(id)) as User | undefined) ?? null;
}

/** Get or create the device user. Only call from route handlers / server actions (sets a cookie). */
export async function ensureUser(name?: string): Promise<User> {
  const jar = await cookies();
  let user = await currentUser();
  if (!user) {
    user = { id: randomUUID(), name: "", hue: Math.floor(Math.random() * 360) };
    await db.prepare("INSERT INTO users (id, name, hue, created_at) VALUES (?, ?, ?, ?)").run(user.id, "", user.hue, Date.now());
    jar.set(COOKIE, user.id, cookieOptions);
  }
  const clean = name?.trim().slice(0, 24);
  if (clean && clean !== user.name) {
    await db.prepare("UPDATE users SET name = ? WHERE id = ?").run(clean, user.id);
    user.name = clean;
  }
  return user;
}
