import { headers } from "next/headers";
import { db } from "./db";

export const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

/**
 * Count one hit for `key` in a fixed time window, kept in the DB so every server instance shares it.
 * Returns false once the key has had more than `max` hits in the current window.
 */
export async function allow(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const start = now - (now % windowMs);
  const row = (await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, n) VALUES (?, ?, 1)
       ON CONFLICT(key) DO UPDATE SET n = CASE WHEN window_start = excluded.window_start THEN n + 1 ELSE 1 END, window_start = excluded.window_start
       RETURNING n`,
    )
    .get(key, start)) as { n: number };
  // Old windows are dead weight; sweep them now and then.
  if (Math.random() < 0.01) await db.prepare("DELETE FROM rate_limits WHERE window_start < ?").run(now - 2 * DAY);
  return row.n <= max;
}

/** Like allow(), but throws a readable error when the limit is hit. */
export async function limit(key: string, max: number, windowMs: number, message = "Too many requests. Wait a little and try again.") {
  if (!(await allow(key, max, windowMs))) throw new Error(message);
}

/** The visitor's IP: Netlify's own header first, then the usual proxy header. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-nf-client-connection-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
