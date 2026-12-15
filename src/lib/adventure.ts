import { randomInt } from "node:crypto";
import { db, tx } from "./db";
import { recommend } from "./recommend";
import { tasteFrom, type TasteRow } from "./taste";
import { tally } from "./tally";
import type { User } from "./session";
import type { AdventureStatus, Place, Prefs, Rec } from "./types";

export type AdventureRow = {
  id: number;
  code: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  date: string;
  time: string;
  group_size: number;
  initial_pref: string;
  host_id: string;
  status: AdventureStatus;
  round: number;
  winner: string | null;
  winner_note: string | null;
  error: string | null;
  created_at: number;
};

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export function byCode(code: string) {
  return db.prepare("SELECT * FROM adventures WHERE code = ?").get(code.toUpperCase()) as AdventureRow | undefined;
}

export function logEvent(advId: number, userId: string | null, kind: string, text: string) {
  db.prepare("INSERT INTO events (adventure_id, user_id, kind, text, created_at) VALUES (?, ?, ?, ?, ?)").run(advId, userId, kind, text, Date.now());
}

const nameOf = (u: { name: string }) => u.name || "Someone";

export function createAdventure(host: User, f: { name: string; city: string; lat: number; lng: number; date: string; time: string; groupSize: number; initialPref: string }) {
  return tx(() => {
    let code = newCode();
    while (byCode(code)) code = newCode();
    const r = db
      .prepare(
        "INSERT INTO adventures (code, name, city, lat, lng, date, time, group_size, initial_pref, host_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run(code, f.name, f.city, f.lat, f.lng, f.date, f.time, f.groupSize, f.initialPref, host.id, Date.now());
    const id = Number(r.lastInsertRowid);
    db.prepare("INSERT INTO members (adventure_id, user_id, joined_at) VALUES (?, ?, ?)").run(id, host.id, Date.now());
    logEvent(id, host.id, "created", `${nameOf(host)} started “${f.name}”`);
    return code;
  });
}

export function isMember(adv: AdventureRow, userId: string) {
  return !!db.prepare("SELECT 1 FROM members WHERE adventure_id = ? AND user_id = ?").get(adv.id, userId);
}

export function join(adv: AdventureRow, user: User) {
  if (adv.status === "done") throw new Error("This adventure has already picked its winner.");
  if (isMember(adv, user.id)) return;
  db.prepare("INSERT INTO members (adventure_id, user_id, joined_at) VALUES (?, ?, ?)").run(adv.id, user.id, Date.now());
  logEvent(adv.id, user.id, "joined", `${nameOf(user)} joined the group`);
}

export function savePrefs(adv: AdventureRow, user: User, prefs: Prefs, done: boolean) {
  const wasDone = (db.prepare("SELECT prefs_done FROM members WHERE adventure_id = ? AND user_id = ?").get(adv.id, user.id) as { prefs_done: number } | undefined)?.prefs_done;
  db.prepare("UPDATE members SET prefs = ?, prefs_done = MAX(prefs_done, ?) WHERE adventure_id = ? AND user_id = ?").run(JSON.stringify(prefs), done ? 1 : 0, adv.id, user.id);
  if (done && !wasDone) logEvent(adv.id, user.id, "prefs", `${nameOf(user)} shared their preferences`);
}

function recsFor(advId: number, round: number): Rec[] {
  return (db.prepare("SELECT place, reason, distance_km FROM recs WHERE adventure_id = ? AND round = ? ORDER BY idx").all(advId, round) as { place: string; reason: string; distance_km: number }[]).map(
    (r) => ({ place: JSON.parse(r.place) as Place, reason: r.reason, distanceKm: r.distance_km }),
  );
}

export function startDiscovery(adv: AdventureRow, user: User) {
  if (adv.host_id !== user.id) throw new Error("Only the host can start discovery.");
  if (adv.status !== "lobby" && !(adv.status === "done" && !adv.winner)) throw new Error("Discovery has already started.");
  const ready = db.prepare("SELECT user_id, prefs FROM members WHERE adventure_id = ? AND prefs_done = 1").all(adv.id) as { user_id: string; prefs: string }[];
  if (!ready.length) throw new Error("At least one person needs to share preferences first.");
  db.prepare("DELETE FROM recs WHERE adventure_id = ?").run(adv.id);
  db.prepare("DELETE FROM votes WHERE adventure_id = ?").run(adv.id);
  db.prepare("UPDATE adventures SET status = 'generating', round = 1, winner = NULL, winner_note = NULL, error = NULL WHERE id = ?").run(adv.id);
  logEvent(adv.id, user.id, "discovery", "Kojo is exploring the city for your group");
  const pinned = (db.prepare("SELECT place FROM pins WHERE adventure_id = ?").all(adv.id) as { place: string }[]).map((r) => JSON.parse(r.place) as Place);

  // Runs after the response; clients poll the adventure state.
  void recommend({
    center: { lat: adv.lat, lng: adv.lng },
    when: new Date(`${adv.date}T${adv.time}`),
    members: ready.map((r) => JSON.parse(r.prefs) as Prefs),
    pinned,
    initialPref: adv.initial_pref,
    taste: groupTaste(adv.id, ready.map((r) => r.user_id)),
  })
    .then(({ recs, usedAI }) =>
      tx(() => {
        const ins = db.prepare("INSERT INTO recs (adventure_id, round, idx, place_id, place, reason, distance_km) VALUES (?, 1, ?, ?, ?, ?, ?)");
        recs.forEach((r, i) => ins.run(adv.id, i, r.place.id, JSON.stringify(r.place), r.reason, r.distanceKm));
        db.prepare("UPDATE adventures SET status = 'voting' WHERE id = ?").run(adv.id);
        logEvent(adv.id, null, "shortlist", `Your shortlist of ${recs.length} places is ready${usedAI ? "" : " (ranked without AI)"}. Time to vote.`);
      }),
    )
    .catch((e: Error) => {
      db.prepare("UPDATE adventures SET status = 'lobby', error = ? WHERE id = ?").run(e.message.slice(0, 300), adv.id);
      logEvent(adv.id, null, "error", "Discovery hit a snag: " + e.message.slice(0, 120));
    });
}

/** What these people liked, passed and saved before, excluding this adventure. */
function groupTaste(advId: number, userIds: string[]) {
  const ph = userIds.map(() => "?").join(",");
  const rows = [
    ...db.prepare(
      `SELECT json_extract(r.place, '$.category') category, v.value value, COUNT(*) n FROM votes v
       JOIN recs r ON r.adventure_id = v.adventure_id AND r.round = v.round AND r.place_id = v.place_id
       WHERE v.round = 1 AND v.adventure_id <> ? AND v.user_id IN (${ph}) GROUP BY 1, 2`,
    ).all(advId, ...userIds),
    ...db.prepare(`SELECT json_extract(place, '$.category') category, 2 value, COUNT(*) n FROM saved WHERE user_id IN (${ph}) GROUP BY 1`).all(...userIds),
  ] as TasteRow[];
  const ids = (sql: string, ...args: (string | number)[]) => new Set((db.prepare(sql).all(...args) as { id: string }[]).map((r) => r.id));
  return {
    ...tasteFrom(rows),
    likedIds: ids(`SELECT DISTINCT place_id id FROM votes WHERE value = 1 AND adventure_id <> ? AND user_id IN (${ph})`, advId, ...userIds),
    savedIds: ids(`SELECT DISTINCT place_id id FROM saved WHERE user_id IN (${ph})`, ...userIds),
  };
}

function memberIds(advId: number) {
  return (db.prepare("SELECT user_id FROM members WHERE adventure_id = ?").all(advId) as { user_id: string }[]).map((r) => r.user_id);
}

function finishedVoters(adv: AdventureRow) {
  const need = recsFor(adv.id, adv.round).length;
  const rows = db.prepare("SELECT user_id, COUNT(*) n FROM votes WHERE adventure_id = ? AND round = ? GROUP BY user_id").all(adv.id, adv.round) as { user_id: string; n: number }[];
  // Round 2 is a single pick per person.
  return new Set(rows.filter((r) => (adv.round === 1 ? r.n >= need : r.n >= 1)).map((r) => r.user_id));
}

export function vote(adv: AdventureRow, user: User, placeId: string, value: number) {
  if (adv.status !== "voting" && adv.status !== "tiebreak") throw new Error("Voting is not open.");
  if (!isMember(adv, user.id)) throw new Error("Join the group to vote.");
  if (!recsFor(adv.id, adv.round).some((r) => r.place.id === placeId)) throw new Error("That place is not on this round's list.");
  tx(() => {
    if (adv.round === 2) db.prepare("DELETE FROM votes WHERE adventure_id = ? AND user_id = ? AND round = 2").run(adv.id, user.id);
    db.prepare("INSERT OR REPLACE INTO votes (adventure_id, user_id, round, place_id, value, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
      adv.id, user.id, adv.round, placeId, value > 0 ? 1 : -1, Date.now(),
    );
  });
  const done = finishedVoters(adv);
  if (done.has(user.id)) {
    const already = db.prepare("SELECT 1 FROM events WHERE adventure_id = ? AND user_id = ? AND kind = ?").get(adv.id, user.id, `voted${adv.round}`);
    if (!already) logEvent(adv.id, user.id, `voted${adv.round}`, `${nameOf(user)} finished ${adv.round === 2 ? "the tie-breaker" : "voting"}`);
  }
  if (memberIds(adv.id).every((id) => done.has(id))) resolveRound(adv);
}

export function undoVote(adv: AdventureRow, user: User) {
  if (adv.status !== "voting" && adv.status !== "tiebreak") throw new Error("Voting is not open.");
  const last = db.prepare("SELECT place_id FROM votes WHERE adventure_id = ? AND user_id = ? AND round = ? ORDER BY created_at DESC LIMIT 1").get(adv.id, user.id, adv.round) as
    | { place_id: string }
    | undefined;
  if (last) db.prepare("DELETE FROM votes WHERE adventure_id = ? AND user_id = ? AND round = ? AND place_id = ?").run(adv.id, user.id, adv.round, last.place_id);
  return last?.place_id ?? null;
}

/** Tally the current round from real votes. Ties go to a tie-breaker round, then to the host. */
export function resolveRound(adv: AdventureRow) {
  const recs = recsFor(adv.id, adv.round);
  const votes = db.prepare("SELECT place_id placeId, value FROM votes WHERE adventure_id = ? AND round = ?").all(adv.id, adv.round) as { placeId: string; value: number }[];
  const t = tally(recs.map((r) => r.place.id), votes);
  const nameById = new Map(recs.map((r) => [r.place.id, r.place.name]));
  tx(() => {
    if (t.kind === "winner") {
      db.prepare("UPDATE adventures SET status = 'done', winner = ?, winner_note = ? WHERE id = ?").run(t.winner, adv.round === 2 ? "Won the tie-breaker" : null, adv.id);
      logEvent(adv.id, null, "winner", `The group picked ${nameById.get(t.winner)}`);
    } else if (t.kind === "none") {
      db.prepare("UPDATE adventures SET status = 'done', winner = NULL, winner_note = 'no-likes' WHERE id = ?").run(adv.id);
      logEvent(adv.id, null, "winner", "Nobody liked this shortlist yet. The host can explore again.");
    } else if (adv.round === 1) {
      const ins = db.prepare("INSERT INTO recs (adventure_id, round, idx, place_id, place, reason, distance_km) SELECT adventure_id, 2, idx, place_id, place, reason, distance_km FROM recs WHERE adventure_id = ? AND round = 1 AND place_id = ?");
      for (const id of t.tied) ins.run(adv.id, id);
      db.prepare("UPDATE adventures SET status = 'tiebreak', round = 2 WHERE id = ?").run(adv.id);
      logEvent(adv.id, null, "tie", `It's a tie between ${t.tied.map((id) => nameById.get(id)).join(" and ")}. One quick tie-breaker!`);
    } else {
      db.prepare("UPDATE adventures SET winner_note = 'awaiting-host' WHERE id = ?").run(adv.id);
      logEvent(adv.id, null, "tie", "Still tied. The host makes the final call.");
    }
  });
}

export function closeVoting(adv: AdventureRow, user: User) {
  if (adv.host_id !== user.id) throw new Error("Only the host can close voting.");
  if (adv.status !== "voting" && adv.status !== "tiebreak") throw new Error("Voting is not open.");
  if (!finishedVoters(adv).size) throw new Error("Nobody has finished voting yet.");
  logEvent(adv.id, user.id, "closed", `${nameOf(user)} closed voting`);
  resolveRound(adv);
}

export function hostDecide(adv: AdventureRow, user: User, placeId: string) {
  if (adv.host_id !== user.id) throw new Error("Only the host can make the final call.");
  if (adv.winner_note !== "awaiting-host") throw new Error("There is no tie to break.");
  const rec = recsFor(adv.id, 2).find((r) => r.place.id === placeId);
  if (!rec) throw new Error("Pick one of the tied places.");
  db.prepare("UPDATE adventures SET status = 'done', winner = ?, winner_note = 'Host’s call after a tied tie-breaker' WHERE id = ?").run(placeId, adv.id);
  logEvent(adv.id, user.id, "winner", `${nameOf(user)} broke the tie: ${rec.place.name}`);
}

export function pinPlace(adv: AdventureRow, user: User, place: Place) {
  if (!isMember(adv, user.id)) throw new Error("Join the group first.");
  if (adv.status !== "lobby") throw new Error("The shortlist is already fixed for this adventure.");
  db.prepare("INSERT OR IGNORE INTO pins (adventure_id, place_id, place, user_id) VALUES (?, ?, ?, ?)").run(adv.id, place.id, JSON.stringify(place), user.id);
  logEvent(adv.id, user.id, "pin", `${nameOf(user)} added ${place.name} to the shortlist`);
}

/** What one viewer may see. Other people's answers and votes are never included; counts only after the result. */
export function viewState(adv: AdventureRow, viewer: User | null) {
  const members = db
    .prepare(
      "SELECT u.id, u.name, u.hue, m.prefs_done FROM members m JOIN users u ON u.id = m.user_id WHERE m.adventure_id = ? ORDER BY m.joined_at",
    )
    .all(adv.id) as { id: string; name: string; hue: number; prefs_done: number }[];
  const voted = adv.status === "voting" || adv.status === "tiebreak" ? finishedVoters(adv) : new Set<string>();
  const me = viewer && members.find((m) => m.id === viewer.id);
  const myRow = me
    ? (db.prepare("SELECT prefs, prefs_done FROM members WHERE adventure_id = ? AND user_id = ?").get(adv.id, viewer!.id) as { prefs: string; prefs_done: number })
    : null;
  const showRecs = adv.status === "voting" || adv.status === "tiebreak" || adv.status === "done";
  const recs = showRecs ? recsFor(adv.id, adv.round) : [];
  const myVotes = me
    ? (db.prepare("SELECT place_id placeId, value FROM votes WHERE adventure_id = ? AND user_id = ? AND round = ? ORDER BY created_at").all(adv.id, viewer!.id, adv.round) as { placeId: string; value: number }[])
    : [];
  let results = null;
  if (adv.status === "done") {
    const r1 = recsFor(adv.id, 1);
    const votes = db.prepare("SELECT place_id placeId, value FROM votes WHERE adventure_id = ? AND round = 1").all(adv.id) as { placeId: string; value: number }[];
    const counts = tally(r1.map((r) => r.place.id), votes).counts;
    const voters = new Set((db.prepare("SELECT DISTINCT user_id FROM votes WHERE adventure_id = ? AND round = 1").all(adv.id) as { user_id: string }[]).map((r) => r.user_id)).size;
    results = { recs: r1, counts, voters };
  }
  const host = members.find((m) => m.id === adv.host_id);
  const pins = (db.prepare("SELECT place FROM pins WHERE adventure_id = ?").all(adv.id) as { place: string }[]).map((r) => JSON.parse(r.place) as Place);
  return {
    code: adv.code,
    name: adv.name,
    city: adv.city,
    center: { lat: adv.lat, lng: adv.lng },
    date: adv.date,
    time: adv.time,
    groupSize: adv.group_size,
    initialPref: adv.initial_pref,
    status: adv.status,
    round: adv.round,
    winner: adv.winner,
    winnerNote: adv.winner_note,
    error: adv.error,
    host: host ? { name: host.name, hue: host.hue } : null,
    isHost: viewer?.id === adv.host_id,
    isMember: !!me,
    members: members.map((m) => ({ id: m.id, name: m.name, hue: m.hue, prefsDone: !!m.prefs_done, votesDone: voted.has(m.id), isHost: m.id === adv.host_id, isMe: m.id === viewer?.id })),
    me: myRow ? { prefs: JSON.parse(myRow.prefs) as Partial<Prefs>, prefsDone: !!myRow.prefs_done, votes: myVotes } : null,
    recs,
    pins,
    results,
  };
}

export type AdventureView = ReturnType<typeof viewState>;

export function myAdventures(userId: string) {
  return db
    .prepare(
      `SELECT a.*, (SELECT COUNT(*) FROM members WHERE adventure_id = a.id) members FROM adventures a
       JOIN members m ON m.adventure_id = a.id WHERE m.user_id = ? ORDER BY a.created_at DESC`,
    )
    .all(userId) as (AdventureRow & { members: number })[];
}

export function winnerPlace(adv: AdventureRow): Place | null {
  if (!adv.winner) return null;
  const r = db.prepare("SELECT place FROM recs WHERE adventure_id = ? AND place_id = ? LIMIT 1").get(adv.id, adv.winner) as { place: string } | undefined;
  return r ? (JSON.parse(r.place) as Place) : null;
}

export function activityFor(userId: string, limit = 30) {
  return db
    .prepare(
      `SELECT e.id, e.kind, e.text, e.created_at, a.code, a.name adventure, u.name actor, u.hue FROM events e
       JOIN adventures a ON a.id = e.adventure_id
       LEFT JOIN users u ON u.id = e.user_id
       WHERE e.adventure_id IN (SELECT adventure_id FROM members WHERE user_id = ?)
       ORDER BY e.created_at DESC LIMIT ?`,
    )
    .all(userId, limit) as { id: number; kind: string; text: string; created_at: number; code: string; adventure: string; actor: string | null; hue: number | null }[];
}
