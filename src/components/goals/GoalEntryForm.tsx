import { useState, type FormEvent } from 'react';
import { addGoalEntry, updateGoalEntry } from '../../data/repositories/goals';
import { isValidIsoDate, todayIso } from '../../domain/dates';
import type { GoalProgress } from '../../domain/goals';
import { centsToInput, parseAmountToCents } from '../../domain/money';
import type { GoalEntry } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { formatCad } from '../../lib/format';
import { Segmented } from '../ui/Segmented';

const TYPES = [
  { value: 'deposit', label: "J'ajoute" },
  { value: 'withdrawal', label: 'Je retire' },
] as const satisfies readonly { value: GoalEntry['type']; label: string }[];

const fieldClass = 'min-w-0 rounded-2xl bg-field px-4 py-3 outline-none';

interface Props {
  progress: GoalProgress;
  /** Versement à modifier. Absent : on en crée un nouveau. */
  entry?: GoalEntry;
  onDone: () => void;
}

export function GoalEntryForm({ progress, entry, onDone }: Props) {
  const { uid } = useUser();
  const [type, setType] = useState<GoalEntry['type']>(entry?.type ?? 'deposit');
  const [amountRaw, setAmountRaw] = useState(entry ? centsToInput(entry.amountCents) : '');
  const [date, setDate] = useState(entry?.date ?? todayIso);
  const [error, setError] = useState<string>();

  // En modification, on retire d'abord l'ancien montant de l'épargne.
  const oldAmount = entry ? (entry.type === 'deposit' ? entry.amountCents : -entry.amountCents) : 0;
  const available = progress.savedCents - oldAmount;

  const suggestions = [
    { label: 'Ce mois-ci', cents: progress.dueThisMonthCents },
    { label: 'Tout ce qui manque', cents: progress.remainingCents },
  ].filter((s, i, all) => s.cents > 0 && all.findIndex((o) => o.cents === s.cents) === i);

  function submit(e: FormEvent) {
    e.preventDefault();
    const amountCents = parseAmountToCents(amountRaw);
    if (amountCents === null) return setError('Montant invalide.');
    if (!isValidIsoDate(date)) return setError('Date invalide.');
    if (available + (type === 'deposit' ? amountCents : -amountCents) < 0) {
      return setError(`Tu ne peux pas retirer plus que l'épargne (${formatCad(Math.max(0, available))}).`);
    }
    const input = { type, amountCents, date };
    if (entry) updateGoalEntry(uid, entry.id, input);
    else addGoalEntry(uid, progress.goal.id, input);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Segmented label="Type de versement" value={type} options={TYPES} onChange={setType} />

      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Montant ($)</span>
          <input
            inputMode="decimal"
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            placeholder="0"
            className={`tabular ${fieldClass}`}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </label>
      </div>

      {!entry && type === 'deposit' && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setAmountRaw(centsToInput(s.cents))}
              className="tabular rounded-full border border-line px-3 py-1.5 text-sm font-semibold"
            >
              {s.label} : {formatCad(s.cents)}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-expense">
          {error}
        </p>
      )}
      <button type="submit" className="rounded-2xl bg-ink py-3 font-bold text-card">
        Enregistrer
      </button>
    </form>
  );
}
