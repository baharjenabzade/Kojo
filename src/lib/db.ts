import { createClient, type InStatement, type InValue, type ResultSet } from "@libsql/client";
import { mkdirSync } from "node:fs";

// Turso in production (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN); a local SQLite file otherwise.
const url = process.env.TURSO_DATABASE_URL || "file:data/kojo.db";
if (url.startsWith("file:")) mkdirSync("data", { recursive: true });
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

const SCHEMA = `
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
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id), amount INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT, adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id), text TEXT NOT NULL, created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS messages_by_adventure ON messages (adventure_id, id);
  CREATE TABLE IF NOT EXISTS reactions (
    message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id),
    emoji TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (message_id, user_id, emoji)
  );
  -- Kojo's own place index, built from an OpenStreetMap extract by scripts/build-places.mts.
  CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY, city TEXT NOT NULL, category TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, json TEXT NOT NULL, updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS places_by_city ON places (city, lat, lng);
  -- Training log: every place shown, its factor scores, and what the group did. Never deleted when a group explores again.
  CREATE TABLE IF NOT EXISTS rec_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE,
    run INTEGER NOT NULL, place_id TEXT NOT NULL, shown_rank INTEGER NOT NULL, pool_rank INTEGER, used_ai INTEGER NOT NULL,
    features TEXT NOT NULL, likes INTEGER, passes INTEGER, won INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS rec_log_by_adventure ON rec_log (adventure_id, run);
  -- After the outing: did each member go to the winner, and how was it (1-5).
  CREATE TABLE IF NOT EXISTS visits (
    adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id),
    place_id TEXT NOT NULL, went INTEGER NOT NULL, rating INTEGER, created_at INTEGER NOT NULL,
    PRIMARY KEY (adventure_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, adventure_id INTEGER NOT NULL REFERENCES adventures(id) ON DELETE CASCADE,
    user_id TEXT, kind TEXT NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL
  );
  -- Sign-in sessions: the cookie holds a random token, stored here only as its SHA-256.
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions (user_id);
  CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, n INTEGER NOT NULL
  );
`;

let schema: Promise<void> | undefined;
// Columns added after launch; ALTER fails harmlessly once the column exists.
const MIGRATIONS = [
  "ALTER TABLE members ADD COLUMN last_seen INTEGER",
  "ALTER TABLE users ADD COLUMN email TEXT",
  "ALTER TABLE users ADD COLUMN pass_hash TEXT",
  "ALTER TABLE adventures ADD COLUMN answer_deadline INTEGER",
  "ALTER TABLE adventures ADD COLUMN meet_lat REAL",
  "ALTER TABLE adventures ADD COLUMN meet_lng REAL",
  "ALTER TABLE adventures ADD COLUMN occasion TEXT",
  "CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email)",
  // 1 once the user has a session; from then on their old id-in-cookie no longer signs them in.
  "ALTER TABLE users ADD COLUMN session_only INTEGER",
];
const migrate = async () => {
  await client.executeMultiple(SCHEMA);
  for (const m of MIGRATIONS) await client.execute(m).catch((e) => { if (!/duplicate column/i.test(String(e))) throw e; });
};
const ready = () => (schema ??= migrate().catch((e) => ((schema = undefined), Promise.reject(e))));

// libSQL rows also carry numeric index keys; copy named columns into plain objects so they serialise cleanly.
const plain = (rs: ResultSet) => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));

async function exec(sql: string, args: InValue[]) {
  await ready();
  return client.execute({ sql, args });
}

/** Same shape as before (prepare → get/all/run), but every call is async. */
export const db = {
  prepare(sql: string) {
    return {
      get: async (...args: InValue[]): Promise<unknown> => plain(await exec(sql, args))[0],
      all: async (...args: InValue[]): Promise<unknown[]> => plain(await exec(sql, args)),
      run: (...args: InValue[]) => exec(sql, args),
      /** A statement for batch(), run later in one transaction. */
      bind: (...args: InValue[]): InStatement => ({ sql, args }),
    };
  },
};

/** Run statements atomically in one write transaction. */
export async function batch(stmts: InStatement[]) {
  await ready();
  await client.batch(stmts, "write");
}
