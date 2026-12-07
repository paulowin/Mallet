import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { CategoryChange, TotalsComparison } from '../../domain/monthSummary';
import type { Category } from '../../domain/types';
import { formatCad, formatMonthLabel } from '../../lib/format';
import { CategoryIcon } from '../ui/CategoryIcon';

interface Props {
  comparison: TotalsComparison;
  increases: CategoryChange[];
  previousMonth: string;
  categoryById: Map<string, Category>;
}

/** Comparaison avec le mois précédent : totaux, puis plus grosses hausses de dépenses. */
export function MonthComparison({ comparison, increases, previousMonth, categoryById }: Props) {
  const prevLabel = formatMonthLabel(previousMonth).split(' ')[0];
  return (
    <div className="rounded-3xl bg-card p-4">
      <ul className="flex flex-col divide-y divide-line">
        <Row label="Entrées" row={comparison.income} goodWhenUp />
        <Row label="Sorties" row={comparison.expense} goodWhenUp={false} />
        <Row label="Solde" row={comparison.balance} goodWhenUp />
      </ul>
      <p className="mt-2 text-xs text-muted">Par rapport à {prevLabel}.</p>

      {increases.length > 0 && (
        <>
          <h3 className="mt-4 mb-2 text-sm font-semibold">Plus grosses hausses</h3>
          <ul className="flex flex-col gap-2">
            {increases.map((c) => {
              const category = categoryById.get(c.categoryId);
              return (
                <li key={c.categoryId} className="flex items-center gap-2 text-sm">
                  <CategoryIcon category={category} size="sm" />
                  <span className="flex-1">{category?.name ?? 'Catégorie supprimée'}</span>
                  <span className="tabular text-muted">{formatCad(c.previousCents)} →</span>
                  <span className="tabular font-semibold">{formatCad(c.currentCents)}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function Row({
  label,
  row,
  goodWhenUp,
}: {
  label: string;
  row: TotalsComparison['income'];
  goodWhenUp: boolean;
}) {
  const up = row.deltaCents > 0;
  const flat = row.deltaCents === 0;
  const good = flat ? null : up === goodWhenUp;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = good === null ? 'text-muted' : good ? 'text-income' : 'text-expense';
  const pct = row.percent === null ? '' : ` (${row.percent > 0 ? '+' : ''}${Math.round(row.percent)} %)`;

  return (
    <li className="flex items-center justify-between py-2.5">
      <span className="font-medium">{label}</span>
      <span className="text-right">
        <span className="tabular block font-bold">{formatCad(row.current)}</span>
        <span className={`tabular flex items-center justify-end gap-0.5 text-xs font-semibold ${tone}`}>
          <Icon size={14} aria-hidden />
          {flat ? 'Stable' : `${up ? '+' : '−'}${formatCad(Math.abs(row.deltaCents))}${pct}`}
        </span>
      </span>
    </li>
  );
}
