// Fair group scoring, after Logic Scoring of Preference (LSP; Solano-Barliza et al., Int. J. Inf. Technol. 2026):
// each member gets a 0-1 satisfaction per place, then a weighted power mean combines members.
// A low exponent makes the mean "conjunctive": one unhappy member pulls the place down, like "average without misery".
// No app imports, so the tests run with plain Node.
import { haversineKm, type Pt } from "./meeting.ts";

/** Weighted power mean of 0-1 scores. r = 1 is the average, r < 1 leans to the lowest score, r = -Infinity is the minimum. */
export function powerMean(xs: number[], r: number, ws: number[] = xs.map(() => 1)) {
  if (!xs.length) return 0;
  const total = ws.reduce((t, w) => t + w, 0);
  const w = ws.map((x) => x / total);
  if (r === -Infinity) return Math.min(...xs);
  if (xs.some((x) => x <= 0) && r <= 0) return 0; // with r <= 0 a zero score vetoes, as in a full conjunction
  if (r === 0) return Math.exp(xs.reduce((t, x, i) => t + w[i] * Math.log(x), 0));
  return Math.pow(xs.reduce((t, x, i) => t + w[i] * Math.pow(x, r), 0), 1 / r);
}

export type MemberPrefs = { interests?: string[]; atmosphere?: string[]; distanceKm?: number; from?: Pt };
/** distanceKm is from the search centre; lat/lng let members who shared a start point be measured from there. */
type PlaceFacts = { category: string; distanceKm: number; moods: string[]; lat?: number; lng?: number };

/** Exponent across members: between the harmonic mean (-1) and the geometric mean (0), so misery counts but does not veto. */
export const GROUP_R = -0.5;
const MEMBER_WEIGHTS = { category: 0.55, mood: 0.25, distance: 0.2 };

/** How happy one member would be with a place, 0-1. Unanswered questions score as neutral. */
export function memberSatisfaction(m: MemberPrefs, p: PlaceFacts) {
  const category = !m.interests?.length ? 0.6 : m.interests.includes(p.category) ? 1 : 0.15;
  const mood = !m.atmosphere?.length ? 0.6 : m.atmosphere.some((a) => p.moods.includes(a)) ? 1 : 0.35;
  const reach = m.distanceKm ?? 5;
  const km = m.from && p.lat != null && p.lng != null ? haversineKm(m.from, { lat: p.lat, lng: p.lng }) : p.distanceKm;
  const distance = Math.max(0.1, Math.min(1, 1.1 - km / reach));
  return powerMean([category, mood, distance], 1, [MEMBER_WEIGHTS.category, MEMBER_WEIGHTS.mood, MEMBER_WEIGHTS.distance]);
}

/** Group-level scores for one place: the fair combination and the least happy member. Individual scores never leave here. */
export function groupFit(members: MemberPrefs[], p: PlaceFacts) {
  const s = members.map((m) => memberSatisfaction(m, p));
  return { fair: powerMean(s, GROUP_R), leastHappy: s.length ? Math.min(...s) : 0 };
}
