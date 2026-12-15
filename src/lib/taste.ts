// Learns what a group tends to like from its members' past adventures (no imports, so it stays testable).

/** value: 1 = liked in a past vote, -1 = passed, 2 = saved place. n = how many. */
export type TasteRow = { category: string | null; value: number; n: number };

export type Taste = {
  /** Per category, roughly -1 (always passed) to +1 (always liked or saved). */
  byCategory: Record<string, number>;
  /** Number of past votes and saves the taste is based on. */
  history: number;
};

const PRIOR = 3; // pseudo-count so one or two swipes don't swing a category hard

export function tasteFrom(rows: TasteRow[]): Taste {
  const tally: Record<string, { up: number; down: number }> = {};
  let history = 0;
  for (const r of rows) {
    if (!r.category || r.n <= 0) continue;
    const t = (tally[r.category] ??= { up: 0, down: 0 });
    if (r.value < 0) t.down += r.n;
    else t.up += r.n;
    history += r.n;
  }
  const byCategory: Record<string, number> = {};
  for (const [c, { up, down }] of Object.entries(tally)) byCategory[c] = (up - down) / (up + down + PRIOR);
  return { byCategory, history };
}

/** Categories the group leans toward or away from, strongest first; for the AI prompt. */
export function tasteHighlights(t: Taste, min = 0.2) {
  const sorted = Object.entries(t.byCategory).sort((a, b) => b[1] - a[1]);
  return {
    likes: sorted.filter(([, v]) => v >= min).map(([c]) => c),
    dislikes: sorted.filter(([, v]) => v <= -min).reverse().map(([c]) => c),
  };
}
