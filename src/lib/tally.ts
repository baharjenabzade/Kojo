export type Vote = { placeId: string; value: number };

export type Tally =
  | { kind: "winner"; winner: string; counts: Record<string, number> }
  | { kind: "tie"; tied: string[]; counts: Record<string, number> }
  | { kind: "none"; counts: Record<string, number> };

/** Count positive votes per place. The winner is decided by votes only, never by AI rank. */
export function tally(placeIds: string[], votes: Vote[]): Tally {
  const counts: Record<string, number> = Object.fromEntries(placeIds.map((id) => [id, 0]));
  for (const v of votes) if (v.value > 0 && v.placeId in counts) counts[v.placeId]++;
  const max = Math.max(0, ...Object.values(counts));
  if (max === 0) return { kind: "none", counts };
  const top = placeIds.filter((id) => counts[id] === max);
  return top.length === 1 ? { kind: "winner", winner: top[0], counts } : { kind: "tie", tied: top, counts };
}
