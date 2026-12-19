// Writes data/training.csv: every logged suggestion with its factor scores and outcome label.
// Run: node --experimental-strip-types scripts/export-training.mts
// Uses TURSO_DATABASE_URL / TURSO_AUTH_TOKEN when set, else the local data/kojo.db.
import { createClient } from "@libsql/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { TRAINING_SQL, toCsv, type LogRow } from "../src/lib/feedback.ts";

const client = createClient({ url: process.env.TURSO_DATABASE_URL || "file:data/kojo.db", authToken: process.env.TURSO_AUTH_TOKEN });
const rs = await client.execute(TRAINING_SQL);
const rows = rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]]))) as unknown as LogRow[];
mkdirSync("data", { recursive: true });
writeFileSync("data/training.csv", toCsv(rows));
const labelled = rows.filter((r) => r.likes != null).length;
console.log(`Wrote data/training.csv: ${labelled} labelled rows from ${new Set(rows.map((r) => r.adventure_id)).size} groups (${rows.length - labelled} still voting).`);
