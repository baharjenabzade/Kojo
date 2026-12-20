// No app imports, so the tests run with plain Node.

/**
 * Exploration slot: when every pick is a kind the group asked for, the last one (never a pinned place)
 * gives way to the best-scoring place of a kind nobody picked, so the group can discover something new
 * and Kojo learns from how they react to it. Returns the swapped-in id, or null.
 */
export function addExploration<T extends { place: { id: string; category: string } }>(chosen: T[], explore: T[], asked: Set<string>, pinned: Set<string>) {
  if (!asked.size || !explore.length || chosen.some((c) => !asked.has(c.place.category))) return null;
  const at = chosen.findLastIndex((c) => !pinned.has(c.place.id));
  if (at < 0) return null;
  chosen[at] = explore[0];
  return explore[0].place.id;
}
