import type { Transaction } from './types';

export interface Totals {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}

export function computeTotals(txs: readonly Pick<Transaction, 'kind' | 'amountCents'>[]): Totals {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const t of txs) {
    if (t.kind === 'income') incomeCents += t.amountCents;
    else expenseCents += t.amountCents;
  }
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}

/** Plus récente d'abord : par date, puis par heure de création. */
export function sortByDateDesc<T extends Pick<Transaction, 'date' | 'createdAt'>>(txs: readonly T[]): T[] {
  return [...txs].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export interface DayGroup<T> {
  date: string;
  items: T[];
}

/** Regroupe par jour, jours les plus récents en premier. */
export function groupByDay<T extends Pick<Transaction, 'date' | 'createdAt'>>(txs: readonly T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const t of sortByDateDesc(txs)) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }
  return groups;
}
