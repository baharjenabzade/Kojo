export type Expense = { payer: string; amount: number };
export type Transfer = { from: string; to: string; amount: number };

/**
 * Split the group's costs equally. Amounts are whole tomans; any remainder goes one toman each
 * to the first members in join order, so the shares always add up to the total exactly.
 * Returns each member's share, their balance (paid minus share) and the fewest-step way to settle up.
 */
export function split(memberIds: string[], expenses: Expense[]) {
  const n = memberIds.length;
  const paid: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, 0]));
  for (const e of expenses) if (e.payer in paid) paid[e.payer] += e.amount;
  const total = Object.values(paid).reduce((s, x) => s + x, 0);
  const base = n ? Math.floor(total / n) : 0;
  const extra = n ? total - base * n : 0;
  const share: Record<string, number> = Object.fromEntries(memberIds.map((id, i) => [id, base + (i < extra ? 1 : 0)]));
  const balance: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, paid[id] - share[id]]));

  // Greedy: the biggest debtor pays the biggest creditor until everyone is even.
  const owe = memberIds.filter((id) => balance[id] < 0).map((id) => ({ id, left: -balance[id] }));
  const get = memberIds.filter((id) => balance[id] > 0).map((id) => ({ id, left: balance[id] }));
  const transfers: Transfer[] = [];
  while (owe.length && get.length) {
    owe.sort((a, b) => b.left - a.left);
    get.sort((a, b) => b.left - a.left);
    const amount = Math.min(owe[0].left, get[0].left);
    transfers.push({ from: owe[0].id, to: get[0].id, amount });
    owe[0].left -= amount;
    get[0].left -= amount;
    if (!owe[0].left) owe.shift();
    if (!get[0].left) get.shift();
  }
  return { total, paid, share, balance, transfers };
}
