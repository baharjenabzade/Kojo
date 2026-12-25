import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { CATEGORIES, CATEGORY_BY_ID, OCCASIONS } from "./categories";
import { isOpenAt } from "./hours";
import { tasteHighlights, type Taste } from "./taste";
import { attachImages, distanceKm, searchPlaces } from "./osm";
import { fmtNum, translate } from "./i18n";
import { addExploration } from "./explore";
import { groupFit } from "./fairness";
import { allow, DAY } from "./limit";
import type { CategoryId, Place, Prefs, Rec } from "./types";

export const ATMOSPHERES = [
  { id: "cozy", label: "Cozy & quiet" },
  { id: "lively", label: "Lively & social" },
  { id: "outdoors", label: "Fresh air" },
  { id: "creative", label: "Creative & cultural" },
  { id: "new", label: "Something new" },
] as const;

export const CONSTRAINTS = [
  { id: "vegetarian", label: "Vegetarian food" },
  { id: "vegan", label: "Vegan food" },
  { id: "halal", label: "Halal food" },
  { id: "wheelchair", label: "Wheelchair access" },
  { id: "kids", label: "Kid-friendly" },
] as const;

const ATMOS_FIT: Record<string, CategoryId[]> = {
  cozy: ["cafe", "culture", "games"],
  lively: ["entertainment", "games", "amusement", "restaurant"],
  outdoors: ["outdoors", "gems", "amusement"],
  creative: ["culture", "gems"],
  new: ["gems", "games", "amusement"],
};

type Group = {
  center: { lat: number; lng: number };
  when: Date;
  members: Prefs[];
  pinned: Place[];
  initialPref?: string;
  /** Who's going, from the new-plan chips: friends | couple | family | team. */
  occasion?: string;
  /** True when the centre is the fair point between members' start points, not the host's meeting point. */
  fairCenter?: boolean;
  /** Learned from members' past adventures and saved places. */
  taste?: Taste & { likedIds: Set<string>; savedIds: Set<string> };
};

/** How much each factor counts. Starting guesses; logged with every shortlist (rec_log) so they can be learned later. */
export const WEIGHTS = {
  interest: 3, // share of members who picked this category, 0-1
  fair: 4, // LSP-style group fit, 0-1: high only when every member is reasonably happy (fairness.ts)
  leastHappy: 0, // the least happy member, 0-1; logged so its weight can be learned
  near: 2, // 1 at the meeting point, 0 at the edge of the search radius
  mood: 1, // share of mood votes this category suits, 0-1
  outdoorSeating: 0.8, // asked for fresh air and has outdoor seating
  openNow: 0.6, // listed open at the planned time
  occasion: 1, // kind of place suits who's going (friends, couple, family, team)
  wellKnown: 0.6, // has a Wikidata or Commons entry
  website: 0.3,
  gemNotAsked: -1.5, // hidden gem nobody asked for
  taste: 2, // group's past liking for this category, -1 to 1
  likedBefore: 0.8, // someone liked this exact place before
  savedBefore: 1, // someone saved this exact place
};
export type Features = Record<keyof typeof WEIGHTS, number>;
export const scoreOf = (f: Features) => (Object.keys(WEIGHTS) as (keyof Features)[]).reduce((t, k) => t + WEIGHTS[k] * f[k], 0);

type Scored = Place & { distanceKm: number; score: number; facts: string[]; features?: Features };

const isFood = (p: Place) => p.category === "cafe" || p.category === "restaurant";

/** Hard constraints: exclude anything OSM says fails them. Unknown stays, flagged in facts. */
function passesConstraints(p: Place, constraints: Set<string>, open: boolean | undefined, facts: string[]) {
  if (open === false) return false;
  if (constraints.has("wheelchair")) {
    if (p.wheelchair === "no") return false;
    facts.push(p.wheelchair === "yes" || p.wheelchair === "limited" ? `wheelchair access: ${p.wheelchair}` : "wheelchair access not recorded");
  }
  for (const d of ["vegetarian", "vegan", "halal"] as const) {
    if (!constraints.has(d) || !isFood(p)) continue;
    const v = p.diet[d];
    if (v === "no") return false;
    facts.push(v === "yes" || v === "only" ? `${d} options listed` : `${d} options not recorded`);
  }
  return true;
}

export function groupSummary(g: Group) {
  const interest: Partial<Record<CategoryId, number>> = {};
  const atmos: Record<string, number> = {};
  const constraints = new Set<string>();
  const budgets: number[] = [];
  const dists: number[] = [];
  const notes: string[] = [];
  if (g.occasion === "family") constraints.add("kids"); // family outings skip bars and nightclubs
  for (const m of g.members) {
    for (const c of m.interests ?? []) interest[c] = (interest[c] ?? 0) + 1;
    for (const a of m.atmosphere ?? []) atmos[a] = (atmos[a] ?? 0) + 1;
    for (const c of m.constraints ?? []) constraints.add(c);
    if (m.budget) budgets.push(m.budget);
    if (m.distanceKm) dists.push(m.distanceKm);
    if (m.notes?.trim()) notes.push(m.notes.trim().slice(0, 200));
  }
  return {
    size: g.members.length,
    interest,
    atmos,
    constraints,
    budget: budgets.length ? Math.min(...budgets) : undefined,
    radiusKm: Math.min(12, Math.max(1, dists.length ? Math.min(...dists) : 5)),
    notes,
    occasion: OCCASIONS.find((o) => o.id === g.occasion),
    fairCenter: !!g.fairCenter,
  };
}

export async function candidates(g: Group): Promise<{ pool: Scored[]; explore: Scored[]; summary: ReturnType<typeof groupSummary> }> {
  const s = groupSummary(g);
  let cats = Object.keys(s.interest) as CategoryId[];
  if (!cats.length) cats = CATEGORIES.map((c) => c.id);
  // A little variety beyond stated interests, as the brief asks for a varied shortlist.
  if (!cats.includes("gems")) cats.push("gems");
  // Kinds nobody picked feed the exploration slot only, so they never crowd the main ranking.
  const others = CATEGORIES.map((c) => c.id).filter((c) => !cats.includes(c));
  const [raw, rawOthers] = await Promise.all([
    searchPlaces({ ...g.center, radiusKm: s.radiusKm, categories: cats, limit: 400 }),
    others.length ? searchPlaces({ ...g.center, radiusKm: s.radiusKm, categories: others, limit: 60 }) : [],
  ]);
  return { pool: scorePlaces(raw, g, s), explore: scorePlaces(rawOthers, g, s), summary: s };
}

function scorePlaces(raw: Awaited<ReturnType<typeof searchPlaces>>, g: Group, s: ReturnType<typeof groupSummary>) {
  const pool: Scored[] = [];
  for (const p of raw) {
    const facts: string[] = [];
    const open = isOpenAt(p, g.when);
    if (!passesConstraints(p, s.constraints, open, facts)) continue;
    if (open === true) facts.push("listed open at your planned time");
    if (s.constraints.has("kids") && /bar|pub|nightclub/i.test(p.kind)) continue;
    const moods = Object.keys(ATMOS_FIT).filter((a) => ATMOS_FIT[a].includes(p.category));
    const fit = groupFit(g.members, { category: p.category, distanceKm: p.distanceKm, moods, lat: p.lat, lng: p.lng, open: open === true });
    const size = Math.max(1, s.size);
    const features: Features = {
      interest: (s.interest[p.category] ?? 0) / size,
      fair: fit.fair,
      leastHappy: fit.leastHappy,
      near: 1 - p.distanceKm / s.radiusKm,
      mood: Object.entries(s.atmos).reduce((t, [a, n]) => t + (moods.includes(a) ? n : 0), 0) / size,
      outdoorSeating: s.atmos.outdoors && p.outdoorSeating ? 1 : 0,
      openNow: open === true ? 1 : 0,
      occasion: s.occasion?.fits.includes(p.category) ? 1 : 0,
      wellKnown: p.wikidata || p.commons ? 1 : 0,
      website: p.website ? 1 : 0,
      gemNotAsked: p.category === "gems" && !s.interest.gems ? 1 : 0,
      taste: g.taste?.byCategory[p.category] ?? 0,
      // Past likes boost silently: individual votes stay private, even across adventures.
      likedBefore: g.taste?.likedIds.has(p.id) ? 1 : 0,
      savedBefore: g.taste?.savedIds.has(p.id) ? 1 : 0,
    };
    if (features.savedBefore) facts.push("saved by someone in your group");
    pool.push({ ...p, score: scoreOf(features), facts, features });
  }
  pool.sort((a, b) => b.score - a.score);
  return pool;
}

/** Greedy pick with a per-category cap so the ten are varied. */
export function diversePick<T extends { category: CategoryId; id: string }>(sorted: T[], n: number, forced: T[] = []) {
  const out: T[] = [...forced];
  const cats = new Set(sorted.map((p) => p.category));
  const cap = Math.max(2, Math.ceil(n / Math.max(1, cats.size)) + 1);
  const count = (c: CategoryId) => out.filter((p) => p.category === c).length;
  for (const p of sorted) {
    if (out.length >= n) break;
    if (!out.some((o) => o.id === p.id) && count(p.category) < cap) out.push(p);
  }
  for (const p of sorted) {
    if (out.length >= n) break;
    if (!out.some((o) => o.id === p.id)) out.push(p);
  }
  return out.slice(0, n);
}

/** Built-in reason, in English and Farsi. Facts are fixed phrases that the dictionary translates. */
function templateReason(p: Scored, s: ReturnType<typeof groupSummary>) {
  const votes = s.interest[p.category] ?? 0;
  const label = CATEGORY_BY_ID[p.category].label;
  const en = [
    votes ? `${votes} of ${s.size} picked ${label.toLowerCase()}` : "a change of pace from the usual",
    s.fairCenter ? `${p.distanceKm.toFixed(1)} km from the middle of your group` : `${p.distanceKm.toFixed(1)} km from your meeting point`,
    ...p.facts.slice(0, 1),
  ];
  const fa = [
    votes ? translate("fa", "{a} of {b} picked {cat}", { a: votes, b: s.size, cat: translate("fa", label) }) : translate("fa", "a change of pace from the usual"),
    translate("fa", s.fairCenter ? "{km} km from the middle of your group" : "{km} km from your meeting point", { km: fmtNum(p.distanceKm, "fa", 1) }),
    ...p.facts.slice(0, 1).map((f) => translate("fa", f)),
  ];
  return { en: en.join(" · ").replace(/^./, (c) => c.toUpperCase()) + ".", fa: fa.join("، ") + "." };
}

const withTemplate = (place: Scored, s: ReturnType<typeof groupSummary>) => {
  const r = templateReason(place, s);
  return { place, reason: r.en, reasonFa: r.fa };
};

const Picks = z.object({
  picks: z.array(z.object({ id: z.string(), reason: z.string(), reason_fa: z.string() })),
});

async function askClaude(pool: Scored[], s: ReturnType<typeof groupSummary>, g: Group, forcedIds: string[]) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  // Spending guard: past the daily cap, groups get the built-in ranking instead.
  if (!(await allow("claude:day", Number(process.env.CLAUDE_DAILY_CAP) || 300, DAY))) return null;
  const client = new Anthropic({ timeout: 60_000 });
  const list = pool.map((p) => ({
    id: p.id,
    name: p.name,
    nameFa: p.nameLocal,
    kind: p.kind,
    category: CATEGORY_BY_ID[p.category].label,
    km: +p.distanceKm.toFixed(1),
    cuisine: p.cuisine,
    facts: p.facts,
    description: p.description?.slice(0, 160),
  }));
  const res = await client.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "low", format: zodOutputFormat(Picks) },
    system:
      "You are Kojo's city exploration agent. You choose places for a group outing from a list of verified OpenStreetMap places. " +
      "Choose only ids from the list. Never add facts that are not in the list (no ratings, prices, hours or claims you cannot see). " +
      "Each reason is one friendly sentence under 22 words that says why this place fits this group's stated interests, mood or constraints. " +
      "reason_fa says the same thing in natural, warm, everyday Persian (Farsi); keep place names as given.",
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          task: `Pick exactly ${Math.min(10, pool.length)} distinct places, ranked best first, varied across kinds. Must include: ${forcedIds.join(", ") || "none"}.`,
          group: {
            people: s.size,
            interests: Object.fromEntries(Object.entries(s.interest).map(([k, v]) => [CATEGORY_BY_ID[k as CategoryId].label, v])),
            mood: s.atmos,
            hardConstraints: [...s.constraints],
            budget: s.budget ? "$".repeat(s.budget) + " (prices are not in the data; do not claim any)" : "not set",
            plannedFor: g.when.toISOString().slice(0, 16),
            hostIdea: g.initialPref || undefined,
            occasion: s.occasion?.label,
            notes: s.notes,
            pastTaste: pastTaste(g),
          },
          places: list,
        }),
      },
    ],
  });
  if (res.stop_reason === "refusal") return null;
  return res.parsed_output;
}

function pastTaste(g: Group) {
  if (!g.taste || g.taste.history < 5) return undefined;
  const label = (c: string) => CATEGORY_BY_ID[c as CategoryId]?.label ?? c;
  const h = tasteHighlights(g.taste);
  return {
    note: "From this group's past votes and saved places. Lean toward these; stated interests for this outing still come first.",
    usuallyLikes: h.likes.map(label),
    usuallyPasses: h.dislikes.map(label),
  };
}

/** Build the fixed shortlist of up to 10 real places with a reason each. */
/** One logged line per place shown: its factors and where the fixed scoring ranked it. */
export type RecLog = { placeId: string; poolRank: number | null; features: Record<string, number | string> };

export async function recommend(g: Group): Promise<{ recs: Rec[]; usedAI: boolean; log: RecLog[] }> {
  const { pool, explore, summary } = await candidates(g);
  const forced: Scored[] = g.pinned.map((p) => ({ ...p, distanceKm: distanceKm(g.center, p), score: 99, facts: ["added by the group"] }));
  const shortlistPool = diversePick(pool.filter((p) => !forced.some((f) => f.id === p.id)), 30, forced);
  if (!shortlistPool.length) throw new Error("No places matched nearby. Try a longer distance or fewer constraints.");

  let chosen: { place: Scored; reason: string; reasonFa: string }[] | null = null;
  let usedAI = false;
  try {
    const ai = await askClaude(shortlistPool, summary, g, forced.map((f) => f.id));
    if (ai) {
      const byId = new Map(shortlistPool.map((p) => [p.id, p]));
      const seen = new Set<string>();
      chosen = [];
      for (const pick of ai.picks) {
        const place = byId.get(pick.id); // validation: only verified ids from the pool survive
        if (!place || seen.has(pick.id)) continue;
        seen.add(pick.id);
        chosen.push({ place, reason: pick.reason.trim().slice(0, 200), reasonFa: pick.reason_fa?.trim().slice(0, 240) || templateReason(place, summary).fa });
      }
      for (const f of forced) if (!seen.has(f.id)) chosen.unshift(withTemplate(f, summary));
      usedAI = chosen.length > 0;
    }
  } catch (e) {
    console.error("[kojo] Claude ranking failed, using built-in ranking:", e);
  }
  const target = Math.min(10, shortlistPool.length);
  if (!chosen || chosen.length < target) {
    const have = new Set((chosen ?? []).map((c) => c.place.id));
    const fill = diversePick(shortlistPool.filter((p) => !have.has(p.id)), target - (chosen?.length ?? 0));
    chosen = [...(chosen ?? []), ...fill.map((p) => withTemplate(p, summary))];
  }
  chosen = chosen.slice(0, 10);
  // gems ride along as the built-in wildcard, so they do not count as exploring.
  const explored = addExploration(chosen, explore.slice(0, 1).map((p) => withTemplate(p, summary)), new Set([...Object.keys(summary.interest), "gems"]), new Set(forced.map((f) => f.id)));
  const withImages = await attachImages(chosen.map((c) => c.place));
  const rankOf = new Map(pool.map((p, i) => [p.id, i]));
  const context = { groupSize: summary.size, radiusKm: summary.radiusKm, hour: g.when.getHours(), weekday: g.when.getDay() };
  const log = chosen.map((c) => ({
    placeId: c.place.id,
    poolRank: rankOf.get(c.place.id) ?? null,
    features: { ...(c.place.features ?? { pinned: 1 }), ...context, category: c.place.category, distanceKm: +c.place.distanceKm.toFixed(2), explore: c.place.id === explored ? 1 : 0 },
  }));
  return {
    usedAI,
    log,
    recs: chosen.map((c, i) => {
      const { score: _s, facts: _f, features: _x, distanceKm: d, ...place } = withImages[i];
      return { place, reason: c.reason, reasonFa: c.reasonFa, distanceKm: +d.toFixed(2) };
    }),
  };
}
