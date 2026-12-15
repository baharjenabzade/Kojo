import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { db } from "./db";

export type User = { id: string; name: string; hue: number };

const COOKIE = "kojo_uid";

/** Read the device user without creating one (safe in server components). */
export async function currentUser(): Promise<User | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id) return null;
  return ((await db.prepare("SELECT id, name, hue FROM users WHERE id = ?").get(id)) as User | undefined) ?? null;
}

/** Get or create the device user. Only call from route handlers / server actions (sets a cookie). */
export async function ensureUser(name?: string): Promise<User> {
  const jar = await cookies();
  let user = await currentUser();
  if (!user) {
    user = { id: randomUUID(), name: "", hue: Math.floor(Math.random() * 360) };
    await db.prepare("INSERT INTO users (id, name, hue, created_at) VALUES (?, ?, ?, ?)").run(user.id, "", user.hue, Date.now());
    jar.set(COOKIE, user.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }
  const clean = name?.trim().slice(0, 24);
  if (clean && clean !== user.name) {
    await db.prepare("UPDATE users SET name = ? WHERE id = ?").run(clean, user.id);
    user.name = clean;
  }
  return user;
}
