import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addRecurring, deleteRecurring, updateRecurring } from '../../data/repositories/recurring';
import { currentMonth } from '../../domain/dates';
import { centsToInput, parseAmountToCents } from '../../domain/money';
import { frequencyLabel, monthlyEquivalentCents } from '../../domain/recurring';
import type { AccountId, Recurring } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { useSharedData } from '../../hooks/DataProvider';
import { formatCad } from '../../lib/format';
import { AccountPicker, CategoryGrid } from '../transactions/fields';

const FREQUENCIES = [1, 2, 3, 4, 6, 12];
const fieldClass = 'rounded-2xl bg-field px-4 py-3 outline-none';

export function RecurringForm({ initial, onDone }: { initial?: Recurring; onDone: () => void }) {
  const { uid } = useUser();
  const { categories } = useSharedData();

  const [label, setLabel] = useState(initial?.label ?? '');
  const [amountRaw, setAmountRaw] = useState(initial ? centsToInput(initial.amountCents) : '');
  const [everyNMonths, setEvery] = useState(initial?.everyNMonths ?? 1);
  const [startMonth, setStartMonth] = useState(initial?.startMonth ?? currentMonth());
  const [day, setDay] = useState(String(initial?.dayOfMonth ?? 1));
  const [categoryId, setCategoryId] = useState<string | undefined>(initial?.categoryId);
  const [accountId, setAccountId] = useState<AccountId>(initial?.accountId ?? 'desjardins');
  const [error, setError] = useState<string>();

  const amountCents = parseAmountToCents(amountRaw);

  function submit(e: FormEvent) {
    e.preventDefault();
    const dayOfMonth = Number(day);
    if (!label.trim()) return setError('Donne un nom à la dépense.');
    if (amountCents === null) return setError('Montant invalide.');
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) return setError('Jour entre 1 et 31.');
    if (!/^\d{4}-\d{2}$/.test(startMonth)) return setError('Mois de départ invalide.');
    if (!categoryId) return setError('Choisis une catégorie.');

    const input = { label: label.trim(), amountCents, everyNMonths, startMonth, dayOfMonth, categoryId, accountId };
    if (initial) updateRecurring(uid, initial.id, input);
    else addRecurring(uid, input);
    onDone();
  }

  function remove() {
    if (!initial) return;
    if (!window.confirm(`Supprimer « ${initial.label} » ? Les transactions déjà ajoutées sont conservées.`)) return;
    deleteRecurring(uid, initial.id);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Nom</span>
        <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} placeholder="Ex. : Spotify" className={fieldClass} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Montant ($)</span>
          <input inputMode="decimal" value={amountRaw} onChange={(e) => setAmountRaw(e.target.value)} placeholder="0" className={`tabular ${fieldClass}`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Jour du mois</span>
          <input inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} className={`tabular ${fieldClass}`} />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Fréquence</span>
        <select value={everyNMonths} onChange={(e) => setEvery(Number(e.target.value))} className={fieldClass}>
          {FREQUENCIES.map((n) => (
            <option key={n} value={n}>
              {frequencyLabel(n)}
            </option>
          ))}
        </select>
        {everyNMonths > 1 && amountCents !== null && (
          <span className="text-sm text-muted">≈ {formatCad(monthlyEquivalentCents({ amountCents, everyNMonths }))} par mois</span>
        )}
      </label>

      {everyNMonths > 1 && (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Un mois où elle est payée</span>
          <input type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} className={fieldClass} />
          <span className="text-xs text-muted">Sert à caler le cycle (ex. : novembre pour OPUS → novembre, mars, juillet).</span>
        </label>
      )}

      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Compte</span>
        <AccountPicker value={accountId} onChange={setAccountId} />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Catégorie</span>
        <CategoryGrid
          categories={categories.filter((c) => c.kind === 'expense' && !c.archived)}
          selectedId={categoryId}
          onSelect={setCategoryId}
        />
      </div>

      {initial && <p className="text-xs text-muted">Les changements s'appliquent aux prochains mois seulement.</p>}

      {error && (
        <p role="alert" className="text-sm font-semibold text-expense">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {initial && (
          <button type="button" onClick={remove} className="flex items-center gap-1 rounded-2xl bg-expense/10 px-4 py-3 font-semibold text-expense">
            <Trash2 size={18} /> Supprimer
          </button>
        )}
        <button type="submit" className="flex-1 rounded-2xl bg-ink py-3 font-bold text-card">
          {initial ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  );
}
