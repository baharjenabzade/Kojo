import { randomInt } from "node:crypto";
import { after } from "next/server";
import { batch, db } from "./db";
import { eventJson as ev, parseReason, reasonJson } from "./i18n";
import { fairMeetingPoint, haversineKm } from "./meeting";
import { recommend } from "./recommend";
import { tasteFrom, type TasteRow } from "./taste";
import { split } from "./split";
import { tally } from "./tally";
import { publicId as pub, type User } from "./session";
import { DAY, limit } from "./limit";
import type { AdventureStatus, CategoryId, Place, Prefs, Rec } from "./types";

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
  occasion: string | null;
  host_id: string;
  status: AdventureStatus;
  round: number;
  winner: string | null;
  winner_note: string | null;
  error: string | null;
  /** When the answer window closes (ms). Set by the first answer; null until then. */
  answer_deadline: number | null;
  meet_lat: number | null;
  meet_lng: number | null;
  created_at: number;
};

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export async function byCode(code: string) {
  return (await db.prepare("SELECT * FROM adventures WHERE code = ?").get(code.toUpperCase())) as AdventureRow | undefined;
}

const eventStmt = (advId: number, userId: string | null, kind: string, text: string) =>
  db.prepare("INSERT INTO events (adventure_id, user_id, kind, text, created_at) VALUES (?, ?, ?, ?, ?)").bind(advId, userId, kind, text, Date.now());

export async function logEvent(advId: number, userId: string | null, kind: string, text: string) {
  await batch([eventStmt(advId, userId, kind, text)]);
}

// Empty names render as "Someone" in the reader's language.
const nameOf = (u: { name: string }) => u.name;
/** Place names for events: English (or OSM) name plus the Persian one for Farsi readers. */
const placeVars = (p: Place, key = "place") => ({ [key]: p.name, [key + "Fa"]: p.nameLocal || p.name });

export async function createAdventure(host: User, f: { name: string; city: string; lat: number; lng: number; date: string; time: string; groupSize: number; initialPref: string; occasion: string | null }) {
  let code = newCode();
  while (await byCode(code)) code = newCode();
  const now = Date.now();
  const id = "(SELECT id FROM adventures WHERE code = ?)";
  await batch([
    db.prepare(
      "INSERT INTO adventures (code, name, city, lat, lng, date, time, group_size, initial_pref, occasion, host_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(code, f.name, f.city, f.lat, f.lng, f.date, f.time, f.groupSize, f.initialPref, f.occasion, host.id, now),
    db.prepare(`INSERT INTO members (adventure_id, user_id, joined_at) VALUES (${id}, ?, ?)`).bind(code, host.id, now),
    db.prepare(`INSERT INTO events (adventure_id, user_id, kind, text, created_at) VALUES (${id}, ?, 'created', ?, ?)`).bind(code, host.id, ev("{name} started “{title}”", { name: nameOf(host), title: f.name }), now),
  ]);
  return code;
}

export async function isMember(adv: AdventureRow, userId: string) {
  return !!(await db.prepare("SELECT 1 FROM members WHERE adventure_id = ? AND user_id = ?").get(adv.id, userId));
}

export async function join(adv: AdventureRow, user: User) {
  if (adv.status === "done") throw new Error("This adventure has already picked its winner.");
  if (await isMember(adv, user.id)) return;
  await batch([
    db.prepare("INSERT OR IGNORE INTO members (adventure_id, user_id, joined_at) VALUES (?, ?, ?)").bind(adv.id, user.id, Date.now()),
    eventStmt(adv.id, user.id, "joined", ev("{name} joined the group", { name: nameOf(user) })),
  ]);
}

/** How long the group gets to answer, counted from the first answer. */
export const ANSWER_WINDOW_MS = 10 * 60_000;

export async function savePrefs(adv: AdventureRow, user: User, prefs: Prefs, done: boolean) {
  const wasDone = ((await db.prepare("SELECT prefs_done FROM members WHERE adventure_id = ? AND user_id = ?").get(adv.id, user.id)) as { prefs_done: number } | undefined)?.prefs_done;
  await db.prepare("UPDATE members SET prefs = ?, prefs_done = MAX(prefs_done, ?) WHERE adventure_id = ? AND user_id = ?").run(JSON.stringify(prefs), done ? 1 : 0, adv.id, user.id);
  if (done && !wasDone) {
    await logEvent(adv.id, user.id, "prefs", ev("{name} shared their preferences", { name: nameOf(user) }));
    // The first answer opens the answer window for everyone else.
    if (adv.status === "lobby" && adv.answer_deadline == null) {
      const at = Date.now() + ANSWER_WINDOW_MS;
      await db.prepare("UPDATE adventures SET answer_deadline = ? WHERE id = ? AND answer_deadline IS NULL").run(at, adv.id);
      adv = { ...adv, answer_deadline: at };
    }
    await maybeAutoStart(adv);
  }
}

/** Answer-time choices the host can pick, in minutes. */
export const TIMER_CHOICES = [5, 10, 15, 30, 60] as const;
const MAX_WINDOW_MS = 2 * 60 * 60_000;

/** The host sets the answer timer to a fresh length, or adds time to the one running. */
export async function setAnswerTimer(adv: AdventureRow, user: User, minutes: number, extend: boolean) {
  if (adv.host_id !== user.id) throw new Error("Only the host can change the timer.");
  if (adv.status !== "lobby") throw new Error("Discovery has already started.");
  if (!(TIMER_CHOICES as readonly number[]).includes(minutes)) throw new Error("Pick one of the timer lengths.");
  const now = Date.now();
  const from = extend && adv.answer_deadline != null ? Math.max(now, adv.answer_deadline) : now;
  const at = Math.min(from + minutes * 60_000, now + MAX_WINDOW_MS);
  await db.prepare("UPDATE adventures SET answer_deadline = ? WHERE id = ?").run(at, adv.id);
  await logEvent(adv.id, user.id, "timer", ev(extend ? "{name} added {n} minutes to answer" : "{name} set {n} minutes to answer", { name: nameOf(user), n: minutes }));
}

/** Answer counts for the lobby: who has joined, who has answered. */
async function answerCounts(advId: number) {
  return (await db.prepare("SELECT COUNT(*) joined, COALESCE(SUM(prefs_done), 0) answered FROM members WHERE adventure_id = ?").get(advId)) as { joined: number; answered: number };
}

/**
 * Starts discovery on its own once the whole group has answered or the answer window has run out.
 * Called from reads too, so it fires without anyone pressing a button. Safe to call often.
 */
export async function maybeAutoStart(adv: AdventureRow) {
  // After a failed try, leave the retry to the host instead of looping on every read.
  if (adv.status !== "lobby" || adv.answer_deadline == null || adv.error) return false;
  const { answered } = await answerCounts(adv.id);
  if (!answered) return false;
  if (answered < adv.group_size && Date.now() < adv.answer_deadline) return false;
  return beginDiscovery(adv, null);
}

async function recsFor(advId: number, round: number): Promise<Rec[]> {
  return ((await db.prepare("SELECT place, reason, distance_km FROM recs WHERE adventure_id = ? AND round = ? ORDER BY idx").all(advId, round)) as { place: string; reason: string; distance_km: number }[]).map(
    (r) => ({ place: JSON.parse(r.place) as Place, ...parseReason(r.reason), distanceKm: r.distance_km }),
  );
}

export async function startDiscovery(adv: AdventureRow, user: User) {
  if (adv.host_id !== user.id) throw new Error("Only the host can start discovery.");
  await limit(`discover:${adv.id}`, 6, DAY, "This plan has explored a lot today. Try again tomorrow.");
  if (adv.status !== "lobby" && !(adv.status === "done" && !adv.winner)) throw new Error("Discovery has already started.");
  // In the lobby, wait for everyone who joined, unless the answer window has closed.
  if (adv.status === "lobby") {
    const { joined, answered } = await answerCounts(adv.id);
    if (answered < joined && (adv.answer_deadline == null || Date.now() < adv.answer_deadline))
      throw new Error("Give everyone a chance to answer first. Kojo starts on its own when the timer ends.");
  }
  if (!(await beginDiscovery(adv, user.id))) throw new Error("Discovery has already started.");
}

/** Claims the adventure (only one caller wins) and runs discovery in the background. */
async function beginDiscovery(adv: AdventureRow, actorId: string | null) {
  const ready = (await db.prepare("SELECT user_id, prefs FROM members WHERE adventure_id = ? AND prefs_done = 1").all(adv.id)) as { user_id: string; prefs: string }[];
  if (!ready.length) throw new Error("At least one person needs to share preferences first.");
  const claim = await db
    .prepare("UPDATE adventures SET status = 'generating', round = 1, winner = NULL, winner_note = NULL, error = NULL WHERE id = ? AND status = ?")
    .run(adv.id, adv.status);
  if (!claim.rowsAffected) return false;
  await batch([
    db.prepare("DELETE FROM recs WHERE adventure_id = ?").bind(adv.id),
    db.prepare("DELETE FROM votes WHERE adventure_id = ?").bind(adv.id),
    eventStmt(adv.id, actorId, "discovery", ev("Kojo is exploring the city for your group")),
  ]);
  const pinned = ((await db.prepare("SELECT place FROM pins WHERE adventure_id = ?").all(adv.id)) as { place: string }[]).map((r) => JSON.parse(r.place) as Place);
  const taste = await groupTaste(adv.id, ready.map((r) => r.user_id));
  const members = ready.map((r) => JSON.parse(r.prefs) as Prefs);
  const center = searchCenter(adv, members);
  const fairCenter = haversineKm(center, { lat: adv.lat, lng: adv.lng }) > 0.3;
  await db.prepare("UPDATE adventures SET meet_lat = ?, meet_lng = ? WHERE id = ?").run(fairCenter ? center.lat : null, fairCenter ? center.lng : null, adv.id);
  if (fairCenter) await logEvent(adv.id, null, "meeting", ev("Kojo searched around a spot that keeps everyone's trip short"));

  const run = Date.now(); // one id per shortlist, for the training log
  // Runs after the response (serverless-safe via after()); clients poll the adventure state.
  after(async () => {
    try {
      const { recs, usedAI, log } = await recommend({
        center,
        fairCenter,
        when: new Date(`${adv.date}T${adv.time}`),
        members,
        pinned,
        initialPref: adv.initial_pref,
        occasion: adv.occasion ?? undefined,
        taste,
      });
      await batch([
        ...recs.map((r, i) =>
          db.prepare("INSERT INTO recs (adventure_id, round, idx, place_id, place, reason, distance_km) VALUES (?, 1, ?, ?, ?, ?, ?)").bind(adv.id, i, r.place.id, JSON.stringify(r.place), reasonJson(r.reason, r.reasonFa), r.distanceKm),
        ),
        ...log.map((l, i) =>
          db.prepare("INSERT INTO rec_log (adventure_id, run, place_id, shown_rank, pool_rank, used_ai, features, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(adv.id, run, l.placeId, i, l.poolRank, usedAI ? 1 : 0, JSON.stringify(l.features), Date.now()),
        ),
        db.prepare("UPDATE adventures SET status = 'voting' WHERE id = ?").bind(adv.id),
        eventStmt(adv.id, null, "shortlist", ev(usedAI ? "Your shortlist of {n} places is ready. Time to vote." : "Your shortlist of {n} places is ready (ranked without AI). Time to vote.", { n: recs.length })),
      ]);
    } catch (e) {
      const msg = (e as Error).message;
      await batch([
        db.prepare("UPDATE adventures SET status = 'lobby', error = ? WHERE id = ?").bind(msg.slice(0, 300), adv.id),
        eventStmt(adv.id, null, "error", ev("Discovery hit a snag: {msg}", { msg: msg.slice(0, 120) })),
      ]);
    }
  });
  return true;
}

/** Search around the fair point between members' start points; members who shared none start at the host's meeting point. */
function searchCenter(adv: AdventureRow, members: Prefs[]) {
  const host = { lat: adv.lat, lng: adv.lng };
  if (!members.some((m) => m.from)) return host;
  // Start points far outside the city are ignored rather than dragging the search away.
  const starts = members.map((m) => (m.from && haversineKm(m.from, host) <= 40 ? m.from : host));
  return fairMeetingPoint(starts);
}

/** What these people liked, passed and saved before, excluding this adventure. */
async function groupTaste(advId: number, userIds: string[]) {
  const ph = userIds.map(() => "?").join(",");
  const rows = [
    ...(await db.prepare(
      `SELECT json_extract(r.place, '$.category') category, v.value value, COUNT(*) n FROM votes v
       JOIN recs r ON r.adventure_id = v.adventure_id AND r.round = v.round AND r.place_id = v.place_id
       WHERE v.round = 1 AND v.adventure_id <> ? AND v.user_id IN (${ph}) GROUP BY 1, 2`,
    ).all(advId, ...userIds)),
    ...(await db.prepare(`SELECT json_extract(place, '$.category') category, 2 value, COUNT(*) n FROM saved WHERE user_id IN (${ph}) GROUP BY 1`).all(...userIds)),
  ] as TasteRow[];
  const ids = async (sql: string, ...args: (string | number)[]) => new Set(((await db.prepare(sql).all(...args)) as { id: string }[]).map((r) => r.id));
  return {
    ...tasteFrom(rows),
    likedIds: await ids(`SELECT DISTINCT place_id id FROM votes WHERE value = 1 AND adventure_id <> ? AND user_id IN (${ph})`, advId, ...userIds),
    savedIds: await ids(`SELECT DISTINCT place_id id FROM saved WHERE user_id IN (${ph})`, ...userIds),
  };
}

async function memberIds(advId: number) {
  return ((await db.prepare("SELECT user_id FROM members WHERE adventure_id = ?").all(advId)) as { user_id: string }[]).map((r) => r.user_id);
}

async function finishedVoters(adv: AdventureRow) {
  const need = (await recsFor(adv.id, adv.round)).length;
  const rows = (await db.prepare("SELECT user_id, COUNT(*) n FROM votes WHERE adventure_id = ? AND round = ? GROUP BY user_id").all(adv.id, adv.round)) as { user_id: string; n: number }[];
  // Round 2 is a single pick per person.
  return new Set(rows.filter((r) => (adv.round === 1 ? r.n >= need : r.n >= 1)).map((r) => r.user_id));
}

export async function vote(adv: AdventureRow, user: User, placeId: string, value: number) {
  if (adv.status !== "voting" && adv.status !== "tiebreak") throw new Error("Voting is not open.");
  if (!(await isMember(adv, user.id))) throw new Error("Join the group to vote.");
  if (!(await recsFor(adv.id, adv.round)).some((r) => r.place.id === placeId)) throw new Error("That place is not on this round's list.");
  await batch([
    ...(adv.round === 2 ? [db.prepare("DELETE FROM votes WHERE adventure_id = ? AND user_id = ? AND round = 2").bind(adv.id, user.id)] : []),
    db.prepare("INSERT OR REPLACE INTO votes (adventure_id, user_id, round, place_id, value, created_at) VALUES (?, ?, ?, ?, ?, ?)").bind(
      adv.id, user.id, adv.round, placeId, value > 0 ? 1 : -1, Date.now(),
    ),
  ]);
  const done = await finishedVoters(adv);
  if (done.has(user.id)) {
    const already = await db.prepare("SELECT 1 FROM events WHERE adventure_id = ? AND user_id = ? AND kind = ?").get(adv.id, user.id, `voted${adv.round}`);
    if (!already) await logEvent(adv.id, user.id, `voted${adv.round}`, ev(adv.round === 2 ? "{name} finished the tie-breaker" : "{name} finished voting", { name: nameOf(user) }));
  }
  if ((await memberIds(adv.id)).every((id) => done.has(id))) await resolveRound(adv);
}

export async function undoVote(adv: AdventureRow, user: User) {
  if (adv.status !== "voting" && adv.status !== "tiebreak") throw new Error("Voting is not open.");
  const last = (await db.prepare("SELECT place_id FROM votes WHERE adventure_id = ? AND user_id = ? AND round = ? ORDER BY created_at DESC LIMIT 1").get(adv.id, user.id, adv.round)) as
    | { place_id: string }
    | undefined;
  if (last) await db.prepare("DELETE FROM votes WHERE adventure_id = ? AND user_id = ? AND round = ? AND place_id = ?").run(adv.id, user.id, adv.round, last.place_id);
  return last?.place_id ?? null;
}

/** Writes an outcome onto this place's row in the group's latest logged shortlist. */
const labelStmt = (advId: number, set: string, placeId: string, ...vals: number[]) =>
  db.prepare(`UPDATE rec_log SET ${set} WHERE adventure_id = ? AND place_id = ? AND run = (SELECT MAX(run) FROM rec_log WHERE adventure_id = ?)`).bind(...vals, advId, placeId, advId);

/** After the outing: did this member go to the winner, and how was it (1-5, only if they went). */
export async function recordVisit(adv: AdventureRow, user: User, went: boolean, rating: number | null) {
  if (adv.status !== "done" || !adv.winner) throw new Error("There is no picked place to rate yet.");
  if (!(await isMember(adv, user.id))) throw new Error("Join the group first.");
  if (rating != null && !(Number.isInteger(rating) && rating >= 1 && rating <= 5)) throw new Error("Pick 1 to 5 stars.");
  await db.prepare("INSERT OR REPLACE INTO visits (adventure_id, user_id, place_id, went, rating, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(adv.id, user.id, adv.winner, went ? 1 : 0, went ? rating : null, Date.now());
}

/** Tally the current round from real votes. Ties go to a tie-breaker round, then to the host. */
export async function resolveRound(adv: AdventureRow) {
  const recs = await recsFor(adv.id, adv.round);
  const votes = (await db.prepare("SELECT place_id placeId, value FROM votes WHERE adventure_id = ? AND round = ?").all(adv.id, adv.round)) as { placeId: string; value: number }[];
  const t = tally(recs.map((r) => r.place.id), votes);
  const byId = new Map(recs.map((r) => [r.place.id, r.place]));
  if (adv.round === 1) await batch(recs.map((r) => labelStmt(adv.id, "likes = ?, passes = ?", r.place.id,
    votes.filter((v) => v.placeId === r.place.id && v.value > 0).length,
    votes.filter((v) => v.placeId === r.place.id && v.value < 0).length)));
  if (t.kind === "winner") {
    await batch([
      db.prepare("UPDATE adventures SET status = 'done', winner = ?, winner_note = ? WHERE id = ?").bind(t.winner, adv.round === 2 ? "Won the tie-breaker" : null, adv.id),
      labelStmt(adv.id, "won = 1", t.winner),
      eventStmt(adv.id, null, "winner", ev("The group picked {place}", placeVars(byId.get(t.winner)!))),
    ]);
  } else if (t.kind === "none") {
    await batch([
      db.prepare("UPDATE adventures SET status = 'done', winner = NULL, winner_note = 'no-likes' WHERE id = ?").bind(adv.id),
      eventStmt(adv.id, null, "winner", ev("Nobody liked this shortlist yet. The host can explore again.")),
    ]);
  } else if (adv.round === 1) {
    // OR IGNORE: two last votes landing together may both resolve the round.
    const copy = "INSERT OR IGNORE INTO recs (adventure_id, round, idx, place_id, place, reason, distance_km) SELECT adventure_id, 2, idx, place_id, place, reason, distance_km FROM recs WHERE adventure_id = ? AND round = 1 AND place_id = ?";
    await batch([
      ...t.tied.map((id) => db.prepare(copy).bind(adv.id, id)),
      db.prepare("UPDATE adventures SET status = 'tiebreak', round = 2 WHERE id = ?").bind(adv.id),
      eventStmt(adv.id, null, "tie", ev("It's a tie between {places}. One quick tie-breaker!", {
        places: t.tied.map((id) => byId.get(id)!.name).join(" and "),
        placesFa: t.tied.map((id) => byId.get(id)!.nameLocal || byId.get(id)!.name).join(" و "),
      })),
    ]);
  } else {
    await batch([
      db.prepare("UPDATE adventures SET winner_note = 'awaiting-host' WHERE id = ?").bind(adv.id),
      eventStmt(adv.id, null, "tie", ev("Still tied. The host makes the final call.")),
    ]);
  }
}

export async function closeVoting(adv: AdventureRow, user: User) {
  if (adv.host_id !== user.id) throw new Error("Only the host can close voting.");
  if (adv.status !== "voting" && adv.status !== "tiebreak") throw new Error("Voting is not open.");
  if (!(await finishedVoters(adv)).size) throw new Error("Nobody has finished voting yet.");
  await logEvent(adv.id, user.id, "closed", ev("{name} closed voting", { name: nameOf(user) }));
  await resolveRound(adv);
}

export async function hostDecide(adv: AdventureRow, user: User, placeId: string) {
  if (adv.host_id !== user.id) throw new Error("Only the host can make the final call.");
  if (adv.winner_note !== "awaiting-host") throw new Error("There is no tie to break.");
  const rec = (await recsFor(adv.id, 2)).find((r) => r.place.id === placeId);
  if (!rec) throw new Error("Pick one of the tied places.");
  await batch([
    db.prepare("UPDATE adventures SET status = 'done', winner = ?, winner_note = 'Host’s call after a tied tie-breaker' WHERE id = ?").bind(placeId, adv.id),
    labelStmt(adv.id, "won = 1", placeId),
    eventStmt(adv.id, user.id, "winner", ev("{name} broke the tie: {place}", { name: nameOf(user), ...placeVars(rec.place) })),
  ]);
}

export async function pinPlace(adv: AdventureRow, user: User, place: Place) {
  if (!(await isMember(adv, user.id))) throw new Error("Join the group first.");
  if (adv.status !== "lobby") throw new Error("The shortlist is already fixed for this adventure.");
  await batch([
    db.prepare("INSERT OR IGNORE INTO pins (adventure_id, place_id, place, user_id) VALUES (?, ?, ?, ?)").bind(adv.id, place.id, JSON.stringify(place), user.id),
    eventStmt(adv.id, user.id, "pin", ev("{name} added {place} to the shortlist", { name: nameOf(user), ...placeVars(place) })),
  ]);
}

/** What one viewer may see. Other people's answers and votes are never included; counts only after the result. */
// Open group pages poll every few seconds, so anyone seen in the last 20 s is "online".
const ONLINE_MS = 20_000;

/** Note that a member has the group open. */
export async function markSeen(adv: AdventureRow, userId: string) {
  await db.prepare("UPDATE members SET last_seen = ? WHERE adventure_id = ? AND user_id = ?").run(Date.now(), adv.id, userId);
}

export async function viewState(adv: AdventureRow, viewer: User | null) {
  const members = (await db
    .prepare(
      "SELECT u.id, u.name, u.hue, m.prefs_done, m.last_seen FROM members m JOIN users u ON u.id = m.user_id WHERE m.adventure_id = ? ORDER BY m.joined_at",
    )
    .all(adv.id)) as { id: string; name: string; hue: number; prefs_done: number; last_seen: number | null }[];
  const voted = adv.status === "voting" || adv.status === "tiebreak" ? await finishedVoters(adv) : new Set<string>();
  const me = viewer && members.find((m) => m.id === viewer.id);
  const myRow = me
    ? ((await db.prepare("SELECT prefs, prefs_done FROM members WHERE adventure_id = ? AND user_id = ?").get(adv.id, viewer!.id)) as { prefs: string; prefs_done: number })
    : null;
  const showRecs = adv.status === "voting" || adv.status === "tiebreak" || adv.status === "done";
  const recs = showRecs ? await recsFor(adv.id, adv.round) : [];
  const myVisit = me && adv.status === "done"
    ? ((await db.prepare("SELECT went, rating FROM visits WHERE adventure_id = ? AND user_id = ?").get(adv.id, viewer!.id)) as { went: number; rating: number | null } | undefined)
    : undefined;
  const myVotes = me
    ? ((await db.prepare("SELECT place_id placeId, value FROM votes WHERE adventure_id = ? AND user_id = ? AND round = ? ORDER BY created_at").all(adv.id, viewer!.id, adv.round)) as { placeId: string; value: number }[])
    : [];
  let results = null;
  if (adv.status === "done") {
    const r1 = await recsFor(adv.id, 1);
    const votes = (await db.prepare("SELECT place_id placeId, value FROM votes WHERE adventure_id = ? AND round = 1").all(adv.id)) as { placeId: string; value: number }[];
    const counts = tally(r1.map((r) => r.place.id), votes).counts;
    const voters = new Set(((await db.prepare("SELECT DISTINCT user_id FROM votes WHERE adventure_id = ? AND round = 1").all(adv.id)) as { user_id: string }[]).map((r) => r.user_id)).size;
    results = { recs: r1, counts, voters };
  }
  const host = members.find((m) => m.id === adv.host_id);
  const pins = ((await db.prepare("SELECT place FROM pins WHERE adventure_id = ?").all(adv.id)) as { place: string }[]).map((r) => JSON.parse(r.place) as Place);
  // Costs and chat are for members only.
  const expenses = me
    ? ((await db.prepare("SELECT id, user_id payer, amount, note, created_at createdAt FROM expenses WHERE adventure_id = ? ORDER BY id").all(adv.id)) as { id: number; payer: string; amount: number; note: string; createdAt: number }[])
    : [];
  const messages = me
    ? ((await db.prepare("SELECT * FROM (SELECT id, user_id userId, text, created_at createdAt FROM messages WHERE adventure_id = ? ORDER BY id DESC LIMIT 100) ORDER BY id").all(adv.id)) as { id: number; userId: string; text: string; createdAt: number }[])
    : [];
  const reacts = messages.length
    ? ((await db.prepare("SELECT message_id messageId, emoji, user_id userId FROM reactions WHERE message_id >= ? AND message_id IN (SELECT id FROM messages WHERE adventure_id = ?) ORDER BY created_at").all(messages[0].id, adv.id)) as { messageId: number; emoji: string; userId: string }[])
    : [];
  const withReactions = messages.map((m) => {
    const byEmoji = new Map<string, string[]>();
    for (const r of reacts) if (r.messageId === m.id) byEmoji.set(r.emoji, [...(byEmoji.get(r.emoji) ?? []), r.userId]);
    return { ...m, userId: pub(m.userId), reactions: [...byEmoji].map(([emoji, users]) => ({ emoji, users: users.map(pub) })) };
  });
  // Every user id below goes out as its public stand-in (see publicId).
  const keyed = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [pub(k), v]));
  const sp = split(members.map((m) => m.id), expenses);
  const costs = me
    ? {
        expenses: expenses.map((e) => ({ ...e, payer: pub(e.payer) })),
        total: sp.total, paid: keyed(sp.paid), share: keyed(sp.share), balance: keyed(sp.balance),
        transfers: sp.transfers.map((x) => ({ ...x, from: pub(x.from), to: pub(x.to) })),
      }
    : null;
  return {
    code: adv.code,
    name: adv.name,
    city: adv.city,
    center: { lat: adv.lat, lng: adv.lng },
    date: adv.date,
    time: adv.time,
    groupSize: adv.group_size,
    answerDeadline: adv.answer_deadline,
    initialPref: adv.initial_pref,
    occasion: adv.occasion,
    status: adv.status,
    round: adv.round,
    winner: adv.winner,
    winnerNote: adv.winner_note,
    error: adv.error,
    host: host ? { name: host.name, hue: host.hue } : null,
    isHost: viewer?.id === adv.host_id,
    isMember: !!me,
    members: members.map((m) => ({ id: pub(m.id), name: m.name, hue: m.hue, prefsDone: !!m.prefs_done, votesDone: voted.has(m.id), isHost: m.id === adv.host_id, isMe: m.id === viewer?.id, lastSeen: m.last_seen, online: m.id === viewer?.id || Date.now() - (m.last_seen ?? 0) < ONLINE_MS })),
    me: myRow ? { prefs: JSON.parse(myRow.prefs) as Partial<Prefs>, prefsDone: !!myRow.prefs_done, votes: myVotes, visit: myVisit ? { went: !!myVisit.went, rating: myVisit.rating } : null } : null,
    recs,
    pins,
    results,
    costs,
    messages: withReactions,
  };
}

export type AdventureView = Awaited<ReturnType<typeof viewState>>;

export async function myAdventures(userId: string) {
  return (await db
    .prepare(
      `SELECT a.*, (SELECT COUNT(*) FROM members WHERE adventure_id = a.id) members FROM adventures a
       JOIN members m ON m.adventure_id = a.id WHERE m.user_id = ? ORDER BY a.created_at DESC`,
    )
    .all(userId)) as (AdventureRow & { members: number })[];
}

const MAX_AMOUNT = 1_000_000_000_000;

export async function addExpense(adv: AdventureRow, user: User, amount: number, note: string) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) throw new Error("Enter an amount in tomans, more than zero.");
  await db.prepare("INSERT INTO expenses (adventure_id, user_id, amount, note, created_at) VALUES (?, ?, ?, ?, ?)").run(adv.id, user.id, amount, note.trim().slice(0, 60), Date.now());
}

/** The person who paid, or the host, can remove a cost. */
export async function removeExpense(adv: AdventureRow, user: User, id: number) {
  const r = (await db.prepare("SELECT user_id FROM expenses WHERE id = ? AND adventure_id = ?").get(id, adv.id)) as { user_id: string } | undefined;
  if (!r) return;
  if (r.user_id !== user.id && adv.host_id !== user.id) throw new Error("Only the person who paid, or the host, can remove this.");
  await db.prepare("DELETE FROM expenses WHERE id = ?").run(id);
}

export async function sendMessage(adv: AdventureRow, user: User, text: string) {
  const clean = text.trim().slice(0, 500);
  if (!clean) throw new Error("Write a message first.");
  await db.prepare("INSERT INTO messages (adventure_id, user_id, text, created_at) VALUES (?, ?, ?, ?)").run(adv.id, user.id, clean, Date.now());
}

/** Quick reactions a member can put on a message; anything else is refused. */
export const REACTIONS = ["👍", "❤️", "😂", "😮", "🎉", "🙏"];

/** Adds the reaction, or takes it back if this person already gave it. */
export async function toggleReaction(adv: AdventureRow, user: User, messageId: number, emoji: string) {
  if (!REACTIONS.includes(emoji)) throw new Error("Pick one of the quick reactions.");
  const m = await db.prepare("SELECT id FROM messages WHERE id = ? AND adventure_id = ?").get(messageId, adv.id);
  if (!m) throw new Error("That message is gone.");
  const del = await db.prepare("DELETE FROM reactions WHERE message_id = ? AND user_id = ? AND emoji = ?").run(messageId, user.id, emoji);
  if (!del.rowsAffected) await db.prepare("INSERT INTO reactions (message_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)").run(messageId, user.id, emoji, Date.now());
}

/** Which category picture suits a plan: the winner's category once decided, else the group's most-picked interest. */
export async function planCategory(adv: AdventureRow): Promise<CategoryId | null> {
  const won = await winnerPlace(adv);
  if (won) return won.category;
  const rows = (await db.prepare("SELECT prefs FROM members WHERE adventure_id = ?").all(adv.id)) as { prefs: string }[];
  const count: Partial<Record<CategoryId, number>> = {};
  for (const r of rows) for (const c of (JSON.parse(r.prefs) as Partial<Prefs>).interests ?? []) count[c] = (count[c] ?? 0) + 1;
  const best = (Object.entries(count) as [CategoryId, number][]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

export async function lastMessage(advId: number) {
  return ((await db.prepare("SELECT m.text, m.created_at at, u.name FROM messages m JOIN users u ON u.id = m.user_id WHERE m.adventure_id = ? ORDER BY m.id DESC LIMIT 1").get(advId)) as { text: string; at: number; name: string } | undefined) ?? null;
}

export async function winnerPlace(adv: AdventureRow): Promise<Place | null> {
  if (!adv.winner) return null;
  const r = (await db.prepare("SELECT place FROM recs WHERE adventure_id = ? AND place_id = ? LIMIT 1").get(adv.id, adv.winner)) as { place: string } | undefined;
  return r ? (JSON.parse(r.place) as Place) : null;
}

export async function activityFor(userId: string, limit = 30) {
  return ((await db
    .prepare(
      `SELECT e.id, e.kind, e.text, e.created_at, a.code, a.name adventure, e.user_id actorId, u.name actor, u.hue FROM events e
       JOIN adventures a ON a.id = e.adventure_id
       LEFT JOIN users u ON u.id = e.user_id
       WHERE e.adventure_id IN (SELECT adventure_id FROM members WHERE user_id = ?)
       ORDER BY e.created_at DESC LIMIT ?`,
    )
    .all(userId, limit)) as { id: number; kind: string; text: string; created_at: number; code: string; adventure: string; actorId: string | null; actor: string | null; hue: number | null }[]).map((e) => ({ ...e, actorId: e.actorId && pub(e.actorId) }));
}

/**
 * How often real Kojo groups picked this place: groups where at least one member liked it, and groups it won.
 * Only Kojo's own votes, never outside ratings.
 */
export async function groupPicks(placeId: string) {
  const r = (await db.prepare(
    "SELECT (SELECT COUNT(DISTINCT adventure_id) FROM votes WHERE place_id = ? AND value > 0) liked, (SELECT COUNT(*) FROM adventures WHERE winner = ?) won",
  ).get(placeId, placeId)) as { liked: number; won: number };
  return { liked: Number(r.liked), won: Number(r.won) };
}
