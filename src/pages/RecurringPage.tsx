import { ChevronLeft, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RecurringForm } from '../components/recurring/RecurringForm';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { Sheet } from '../components/ui/Sheet';
import { Toggle } from '../components/ui/Toggle';
import { setRecurringActive, subscribeRecurring } from '../data/repositories/recurring';
import { frequencyLabel, monthlyEquivalentCents, nextDueMonth } from '../domain/recurring';
import type { Recurring } from '../domain/types';
import { useUser } from '../hooks/AuthProvider';
import { useSharedData } from '../hooks/DataProvider';
import { formatCad, formatMonthLabel } from '../lib/format';

type Editing = { type: 'closed' } | { type: 'new' } | { type: 'edit'; rec: Recurring };

export function RecurringPage() {
  const { uid } = useUser();
  const { categoryById } = useSharedData();
  const [list, setList] = useState<Recurring[] | null>(null);
  const [editing, setEditing] = useState<Editing>({ type: 'closed' });

  useEffect(() => subscribeRecurring(uid, setList, (e) => console.error(e)), [uid]);

  const monthlyTotal = (list ?? []).filter((r) => r.active).reduce((s, r) => s + monthlyEquivalentCents(r), 0);
  const close = () => setEditing({ type: 'closed' });

  return (
    <>
      <header className="mb-4 flex items-center gap-2">
        <Link to="/plus" aria-label="Retour" className="-ml-2 p-2">
          <ChevronLeft size={22} />
        </Link>
        <h1 className="flex-1 text-2xl font-bold">Dépenses fixes</h1>
        <button type="button" onClick={() => setEditing({ type: 'new' })} aria-label="Ajouter une dépense fixe" className="rounded-full bg-card p-2">
          <Plus size={20} />
        </button>
      </header>

      <section className="rounded-3xl bg-hero p-5 text-white">
        <p className="text-sm text-white/70">Total des dépenses fixes actives</p>
        <p className="tabular mt-1 text-3xl font-extrabold">
          {formatCad(monthlyTotal)}
          <span className="text-base font-semibold text-white/70"> / mois</span>
        </p>
        <p className="mt-1 text-xs text-white/60">Ajoutées automatiquement au début de chaque mois.</p>
      </section>

      {list === null ? (
        <p className="mt-6 text-muted">Chargement…</p>
      ) : list.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-card p-6 text-center text-muted">Aucune dépense fixe.</p>
      ) : (
        <ul className="mt-5 flex flex-col gap-2">
          {list.map((r) => (
            <li key={r.id} className={`flex items-center gap-3 rounded-2xl bg-card p-3 ${r.active ? '' : 'opacity-60'}`}>
              <button
                type="button"
                onClick={() => setEditing({ type: 'edit', rec: r })}
                aria-label={`Modifier ${r.label}`}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <CategoryIcon category={categoryById.get(r.categoryId)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.label}</span>
                  <span className="block text-sm text-muted">
                    {frequencyLabel(r.everyNMonths)} · le {r.dayOfMonth}
                  </span>
                  <span className="block text-xs text-muted">
                    {r.active ? `Prochain ajout : ${formatMonthLabel(nextDueMonth(r))}` : 'Désactivée'}
                  </span>
                </span>
                <span className="text-right">
                  <span className="tabular block font-bold">{formatCad(r.amountCents)}</span>
                  {r.everyNMonths > 1 && (
                    <span className="tabular block text-xs text-muted">≈ {formatCad(monthlyEquivalentCents(r))}/mois</span>
                  )}
                </span>
              </button>
              <Toggle checked={r.active} onChange={(v) => setRecurringActive(uid, r.id, v)} label={`Activer ${r.label}`} />
            </li>
          ))}
        </ul>
      )}

      <Sheet open={editing.type === 'new'} title="Nouvelle dépense fixe" onClose={close}>
        {editing.type === 'new' && <RecurringForm onDone={close} />}
      </Sheet>
      <Sheet open={editing.type === 'edit'} title="Modifier la dépense fixe" onClose={close}>
        {editing.type === 'edit' && <RecurringForm key={editing.rec.id} initial={editing.rec} onDone={close} />}
      </Sheet>
    </>
  );
}
