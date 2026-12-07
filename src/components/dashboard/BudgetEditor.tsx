import { useState, type FormEvent } from 'react';
import { setCategoryBudget } from '../../data/repositories/categories';
import { centsToInput, parseAmountToCents } from '../../domain/money';
import { useUser } from '../../hooks/AuthProvider';
import { useSharedData } from '../../hooks/DataProvider';
import { CategoryIcon } from '../ui/CategoryIcon';

/** Saisie des budgets mensuels de chaque catégorie de dépense. Vide = pas de budget. */
export function BudgetEditor({ onDone }: { onDone: () => void }) {
  const { uid } = useUser();
  const { categories } = useSharedData();
  const expenseCategories = categories.filter((c) => c.kind === 'expense' && !c.archived);

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      expenseCategories.map((c) => [c.id, c.monthlyBudgetCents ? centsToInput(c.monthlyBudgetCents) : '']),
    ),
  );
  const [invalid, setInvalid] = useState<string[]>([]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const bad: string[] = [];
    const changes: [string, number | null][] = [];
    for (const c of expenseCategories) {
      const raw = values[c.id]?.trim() ?? '';
      const cents = raw === '' ? null : parseAmountToCents(raw);
      if (raw !== '' && cents === null) bad.push(c.id);
      else if (cents !== (c.monthlyBudgetCents ?? null)) changes.push([c.id, cents]);
    }
    setInvalid(bad);
    if (bad.length > 0) return;
    for (const [id, cents] of changes) setCategoryBudget(uid, id, cents);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <p className="mb-2 text-sm text-muted">Montant maximal par mois. Laisse vide pour ne pas suivre une catégorie.</p>
      {expenseCategories.map((c) => (
        <label key={c.id} className="flex items-center gap-3 rounded-2xl bg-field px-3 py-2">
          <CategoryIcon category={c} size="sm" />
          <span className="flex-1 font-medium">{c.name}</span>
          <input
            inputMode="decimal"
            aria-label={`Budget ${c.name}`}
            placeholder="—"
            value={values[c.id] ?? ''}
            onChange={(e) => setValues((v) => ({ ...v, [c.id]: e.target.value }))}
            aria-invalid={invalid.includes(c.id)}
            className={`tabular w-24 rounded-xl bg-card px-2 py-1.5 text-right outline-none ${
              invalid.includes(c.id) ? 'ring-2 ring-expense' : ''
            }`}
          />
          <span className="text-muted">$</span>
        </label>
      ))}
      {invalid.length > 0 && (
        <p role="alert" className="text-sm font-semibold text-expense">
          Corrige les montants en rouge.
        </p>
      )}
      <button type="submit" className="mt-3 rounded-2xl bg-ink py-3 font-bold text-card">
        Enregistrer
      </button>
    </form>
  );
}
