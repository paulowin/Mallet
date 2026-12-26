import { useState, type FormEvent } from 'react';
import { updateSettings } from '../../data/repositories/settings';
import { centsToInput, parseAmountToCents } from '../../domain/money';
import { useUser } from '../../hooks/AuthProvider';

export function LoanCapForm({ capCents, onDone }: { capCents: number; onDone: () => void }) {
  const { uid } = useUser();
  const [raw, setRaw] = useState(centsToInput(capCents));
  const [error, setError] = useState<string>();

  function submit(e: FormEvent) {
    e.preventDefault();
    const cents = parseAmountToCents(raw);
    if (cents === null) return setError('Montant invalide.');
    updateSettings(uid, { loanCapCents: cents });
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Plafond ($)</span>
        <input
          inputMode="decimal"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="tabular rounded-2xl bg-field px-4 py-3 outline-none"
        />
        <span className="text-sm text-muted">Total que tu acceptes de prêter en même temps, toutes personnes confondues.</span>
      </label>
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
