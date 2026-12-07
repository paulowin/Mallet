import type { Totals } from './transactions';
import type { Transaction } from './types';

export interface CategoryAmount {
  categoryId: string;
  cents: number;
}

/** Total des sorties par catégorie, du plus gros au plus petit. */
export function expensesByCategory(txs: readonly Pick<Transaction, 'kind' | 'amountCents' | 'categoryId'>[]): CategoryAmount[] {
  const totals = new Map<string, number>();
  for (const t of txs) {
    if (t.kind !== 'expense') continue;
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amountCents);
  }
  return [...totals]
    .map(([categoryId, cents]) => ({ categoryId, cents }))
    .sort((a, b) => b.cents - a.cents || a.categoryId.localeCompare(b.categoryId));
}

export interface Slice {
  /** null = regroupement « Autres ». */
  categoryId: string | null;
  cents: number;
  /** Part du total, entre 0 et 1. */
  share: number;
}

/**
 * Garde les `max` plus grosses catégories et regroupe le reste dans « Autres »,
 * pour que l'anneau reste lisible.
 */
export function topSlices(rows: readonly CategoryAmount[], max = 5): Slice[] {
  const total = rows.reduce((s, r) => s + r.cents, 0);
  if (total === 0) return [];
  const keepAll = rows.length <= max + 1; // inutile de créer « Autres » pour une seule catégorie
  const kept = keepAll ? rows : rows.slice(0, max);
  const slices: Slice[] = kept.map((r) => ({ categoryId: r.categoryId, cents: r.cents, share: r.cents / total }));
  if (!keepAll) {
    const rest = rows.slice(max).reduce((s, r) => s + r.cents, 0);
    slices.push({ categoryId: null, cents: rest, share: rest / total });
  }
  return slices;
}

export type BudgetLevel = 'ok' | 'warning' | 'over';

export interface BudgetStatus {
  spentCents: number;
  budgetCents: number;
  /** Peut dépasser 1. */
  ratio: number;
  /** Négatif en cas de dépassement. */
  remainingCents: number;
  level: BudgetLevel;
}

/** Seuil à partir duquel on prévient que le budget est presque atteint. */
export const BUDGET_WARNING_RATIO = 0.8;

export function budgetStatus(spentCents: number, budgetCents: number): BudgetStatus {
  const ratio = budgetCents > 0 ? spentCents / budgetCents : spentCents > 0 ? Infinity : 0;
  const level: BudgetLevel = spentCents > budgetCents ? 'over' : ratio >= BUDGET_WARNING_RATIO ? 'warning' : 'ok';
  return { spentCents, budgetCents, ratio, remainingCents: budgetCents - spentCents, level };
}

/** Variation en pourcentage ; null si le mois précédent vaut 0 (pas de base de comparaison). */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export interface TotalsComparison {
  income: { current: number; previous: number; deltaCents: number; percent: number | null };
  expense: { current: number; previous: number; deltaCents: number; percent: number | null };
  balance: { current: number; previous: number; deltaCents: number; percent: number | null };
}

export function compareTotals(current: Totals, previous: Totals): TotalsComparison {
  const row = (c: number, p: number) => ({ current: c, previous: p, deltaCents: c - p, percent: percentChange(c, p) });
  return {
    income: row(current.incomeCents, previous.incomeCents),
    expense: row(current.expenseCents, previous.expenseCents),
    balance: row(current.balanceCents, previous.balanceCents),
  };
}

export interface CategoryChange {
  categoryId: string;
  currentCents: number;
  previousCents: number;
  deltaCents: number;
}

/** Les catégories dont les dépenses ont le plus augmenté par rapport au mois précédent. */
export function biggestIncreases(
  current: readonly CategoryAmount[],
  previous: readonly CategoryAmount[],
  limit = 3,
): CategoryChange[] {
  const prev = new Map(previous.map((r) => [r.categoryId, r.cents]));
  return current
    .map((r) => {
      const previousCents = prev.get(r.categoryId) ?? 0;
      return { categoryId: r.categoryId, currentCents: r.cents, previousCents, deltaCents: r.cents - previousCents };
    })
    .filter((c) => c.deltaCents > 0)
    .sort((a, b) => b.deltaCents - a.deltaCents)
    .slice(0, limit);
}
