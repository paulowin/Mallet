import { useMemo } from 'react';
import { addMonths } from '../domain/dates';
import {
  biggestIncreases,
  budgetStatus,
  compareTotals,
  expensesByCategory,
  topSlices,
} from '../domain/monthSummary';
import { computeTotals } from '../domain/transactions';
import { useSharedData } from './DataProvider';
import { useMonthTransactions } from './useMonthTransactions';

/** Tout ce que la vue mensuelle affiche, calculé à partir du mois et du mois précédent. */
export function useMonthSummary(month: string) {
  const previousMonth = addMonths(month, -1);
  const current = useMonthTransactions(month);
  const previous = useMonthTransactions(previousMonth);
  const { categories } = useSharedData();

  return useMemo(() => {
    const totals = computeTotals(current.transactions);
    const byCategory = expensesByCategory(current.transactions);
    const prevByCategory = expensesByCategory(previous.transactions);
    const spent = new Map(byCategory.map((r) => [r.categoryId, r.cents]));

    const budgets = categories
      .filter((c) => c.kind === 'expense' && !c.archived && (c.monthlyBudgetCents ?? 0) > 0)
      .map((category) => ({ category, status: budgetStatus(spent.get(category.id) ?? 0, category.monthlyBudgetCents!) }))
      .sort((a, b) => b.status.ratio - a.status.ratio);

    return {
      previousMonth,
      transactions: current.transactions,
      loading: current.loading,
      totals,
      slices: topSlices(byCategory),
      budgets,
      overBudget: budgets.filter((b) => b.status.level === 'over'),
      comparison: compareTotals(totals, computeTotals(previous.transactions)),
      increases: biggestIncreases(byCategory, prevByCategory),
      hasPrevious: previous.transactions.length > 0,
    };
  }, [current.transactions, current.loading, previous.transactions, categories, previousMonth]);
}
