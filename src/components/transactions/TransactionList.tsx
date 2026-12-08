import { getAccount } from '../../domain/defaults';
import { groupByDay } from '../../domain/transactions';
import type { Transaction } from '../../domain/types';
import { useSharedData } from '../../hooks/DataProvider';
import { formatDayLabel, formatSignedCad, formatXof } from '../../lib/format';
import { CategoryIcon } from '../ui/CategoryIcon';

interface Props {
  transactions: Transaction[];
  onSelect: (t: Transaction) => void;
  /** Limite le nombre de lignes (aperçu sur l'accueil). */
  limit?: number;
}

export function TransactionList({ transactions, onSelect, limit }: Props) {
  const groups = groupByDay(transactions);
  let remaining = limit ?? Infinity;

  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => {
        if (remaining <= 0) return null;
        const items = g.items.slice(0, remaining);
        remaining -= items.length;
        return (
          <section key={g.date}>
            <h3 className="mb-2 text-sm font-medium text-muted first-letter:uppercase">{formatDayLabel(g.date)}</h3>
            <ul className="flex flex-col gap-2">
              {items.map((t) => (
                <li key={t.id}>
                  <TransactionRow tx={t} onClick={() => onSelect(t)} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function TransactionRow({ tx, onClick }: { tx: Transaction; onClick: () => void }) {
  const { categoryById } = useSharedData();
  const category = categoryById.get(tx.categoryId);
  const account = getAccount(tx.accountId);
  const subtitle = [tx.note, account.name].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] active:scale-[0.99]"
    >
      <CategoryIcon category={category} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-semibold">{category?.name ?? 'Catégorie supprimée'}</span>
          {tx.source === 'recurring' && (
            <span className="shrink-0 rounded-full bg-brand-lavender/25 px-1.5 py-0.5 text-[10px] font-bold uppercase">Fixe</span>
          )}
        </span>
        <span className="block truncate text-sm text-muted">{subtitle}</span>
      </span>
      <span className="text-right">
        <span className={`tabular block font-bold ${tx.kind === 'income' ? 'text-income' : 'text-expense'}`}>
          {formatSignedCad(tx.amountCents, tx.kind)}
        </span>
        {tx.originalAmountXof !== undefined && (
          <span className="tabular block text-xs text-muted">{formatXof(tx.originalAmountXof)}</span>
        )}
      </span>
    </button>
  );
}
