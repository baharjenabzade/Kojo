// Turns the training log (rec_log + visits) into labelled rows for learning the scoring weights.
// No imports from the app, so scripts/export-training.mts can run it with plain Node.

export type LogRow = {
  adventure_id: number;
  run: number;
  place_id: string;
  shown_rank: number;
  pool_rank: number | null;
  used_ai: number;
  features: string; // JSON
  likes: number | null; // null until the group finished voting
  passes: number | null;
  won: number;
  went: number | null; // members who said they went (winner only)
  answers: number | null; // members who answered "did you go?"
  avg_rating: number | null;
};

/**
 * Graded label for learning to rank, highest = best outcome:
 * 0 nobody liked it, 1 liked by someone, 2 won the vote, 3 won and someone went, 4 went and rated 4+ on average.
 */
export function relevance(r: Pick<LogRow, "likes" | "won" | "went" | "avg_rating">) {
  if (r.won) {
    if (r.went && r.avg_rating != null && r.avg_rating >= 4) return 4;
    return r.went ? 3 : 2;
  }
  return r.likes ? 1 : 0;
}

/** One CSV with a column per factor. Only shortlists whose vote has finished are labelled. */
export function toCsv(rows: LogRow[]) {
  const done = rows.filter((r) => r.likes != null);
  const parsed = done.map((r) => JSON.parse(r.features) as Record<string, number | string>);
  const keys = [...new Set(parsed.flatMap((f) => Object.keys(f)))].sort();
  const head = ["adventure_id", "run", "place_id", "shown_rank", "pool_rank", "used_ai", ...keys, "likes", "passes", "like_share", "won", "went", "answers", "avg_rating", "relevance"];
  const cell = (v: unknown) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const lines = done.map((r, i) => {
    const votes = (r.likes ?? 0) + (r.passes ?? 0);
    return [
      r.adventure_id, r.run, r.place_id, r.shown_rank, r.pool_rank, r.used_ai,
      ...keys.map((k) => parsed[i][k]),
      r.likes, r.passes, votes ? +((r.likes ?? 0) / votes).toFixed(3) : null, r.won, r.went, r.answers,
      r.avg_rating == null ? null : +r.avg_rating.toFixed(2), relevance(r),
    ].map(cell).join(",");
  });
  return [head.join(","), ...lines].join("\n") + "\n";
}

/** The query both the export script and any later job use. Visits only count for the winning place. */
export const TRAINING_SQL = `
  SELECT r.adventure_id, r.run, r.place_id, r.shown_rank, r.pool_rank, r.used_ai, r.features, r.likes, r.passes, r.won,
    CASE WHEN r.won = 1 THEN v.went END went, CASE WHEN r.won = 1 THEN v.answers END answers, CASE WHEN r.won = 1 THEN v.avg_rating END avg_rating
  FROM rec_log r
  LEFT JOIN (SELECT adventure_id, place_id, SUM(went) went, COUNT(*) answers, AVG(rating) avg_rating FROM visits GROUP BY 1, 2) v
    ON v.adventure_id = r.adventure_id AND v.place_id = r.place_id
  ORDER BY r.adventure_id, r.run, r.shown_rank`;
