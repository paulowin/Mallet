import { AlertTriangle, CircleAlert } from 'lucide-react';
import type { BudgetStatus } from '../../domain/monthSummary';
import type { Category } from '../../domain/types';
import { formatCad } from '../../lib/format';
import { CategoryIcon } from '../ui/CategoryIcon';

export interface BudgetRow {
  category: Category;
  status: BudgetStatus;
}

const BAR_COLOR = { ok: 'bg-brand-teal', warning: 'bg-brand-yellow', over: 'bg-expense' } as const;

export function BudgetList({ rows, onEdit }: { rows: BudgetRow[]; onEdit: () => void }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-3xl bg-card p-5 text-center">
        <p className="text-muted">Aucun budget défini.</p>
        <button type="button" onClick={onEdit} className="mt-2 text-sm font-semibold text-brand-blue">
          Définir mes budgets
        </button>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3">
      {rows.map(({ category, status }) => (
        <li key={category.id} className="rounded-2xl bg-card p-3">
          <div className="flex items-center gap-2">
            <CategoryIcon category={category} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{category.name}</span>
          </div>
          <p className="tabular mt-2 font-bold">
            {formatCad(status.spentCents)}
            <span className="text-xs font-medium text-muted"> / {formatCad(status.budgetCents)}</span>
          </p>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-field"
            role="progressbar"
            aria-label={`Budget ${category.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round(status.ratio * 100))}
          >
            <div
              className={`h-full rounded-full ${BAR_COLOR[status.level]}`}
              style={{ width: `${Math.min(100, status.ratio * 100)}%` }}
            />
          </div>
          <BudgetNote status={status} />
        </li>
      ))}
    </ul>
  );
}

function BudgetNote({ status }: { status: BudgetStatus }) {
  if (status.level === 'over') {
    return (
      <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-expense">
        <CircleAlert size={13} /> Dépassé de {formatCad(-status.remainingCents)}
      </p>
    );
  }
  if (status.level === 'warning') {
    return (
      <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-muted">
        <AlertTriangle size={13} className="text-brand-yellow" /> Reste {formatCad(status.remainingCents)}
      </p>
    );
  }
  return <p className="mt-1.5 text-xs text-muted">Reste {formatCad(status.remainingCents)}</p>;
}
