import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

const g = globalThis as unknown as { __kojoDb?: DatabaseSync };

function open() {
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, "kojo.db"));
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', hue INTEGER NOT NULL, created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS place_cache (
      key TEXT PRIMARY KEY, json TEXT NOT NULL, fetched_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS saved (
      user_id TEXT NOT NULL REFERENCES users(id), place_id TEXT NOT NULL, place TEXT NOT NULL,
      collection TEXT NOT NULL DEFAULT 'Favourites', city TEXT NOT NULL DEFAULT 'Tehran', created_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, place_id)
    );
    CREATE TABLE IF NOT EXISTS adventures (
      id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
      city TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL,
      group_size INTEGER NOT NULL, initial_pref TEXT NOT NULL DEFAULT '', host_id TEXT NOT NULL REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'lobby', round INTEGER NOT NULL DEFAULT 1, winner TEXT, winner_note TEXT,
      error TEXT, created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS members (
      adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id),
      prefs TEXT NOT NULL DEFAULT '{}', prefs_done INTEGER NOT NULL DEFAULT 0, joined_at INTEGER NOT NULL,
      PRIMARY KEY (adventure_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS pins (
      adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE, place_id TEXT NOT NULL, place TEXT NOT NULL,
      user_id TEXT NOT NULL, PRIMARY KEY (adventure_id, place_id)
    );
    CREATE TABLE IF NOT EXISTS recs (
      adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE, round INTEGER NOT NULL, idx INTEGER NOT NULL,
      place_id TEXT NOT NULL, place TEXT NOT NULL, reason TEXT NOT NULL, distance_km REAL NOT NULL,
      PRIMARY KEY (adventure_id, round, place_id)
    );
    CREATE TABLE IF NOT EXISTS votes (
      adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE, user_id TEXT NOT NULL, round INTEGER NOT NULL,
      place_id TEXT NOT NULL, value INTEGER NOT NULL, created_at INTEGER NOT NULL,
      PRIMARY KEY (adventure_id, user_id, round, place_id)
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE,
      user_id TEXT, kind TEXT NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL
    );
  `);
  return db;
}

export const db = (g.__kojoDb ??= open());

export function tx<T>(fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
