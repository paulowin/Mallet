import { TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addLoanEntry, updateLoanEntry } from '../../data/repositories/loans';
import { isValidIsoDate, todayIso } from '../../domain/dates';
import { capStatus, findPersonByName, type PersonBalance } from '../../domain/loans';
import { centsToInput, parseAmountToCents } from '../../domain/money';
import type { LoanEntry } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { formatCad } from '../../lib/format';
import { Segmented } from '../ui/Segmented';

const TYPES = [
  { value: 'loan', label: "J'ai prêté" },
  { value: 'repayment', label: "On m'a remboursé" },
] as const satisfies readonly { value: LoanEntry['type']; label: string }[];

const fieldClass = 'rounded-2xl bg-field px-4 py-3 outline-none';

interface Props {
  balances: PersonBalance[];
  owedCents: number;
  capCents: number;
  initialPersonId?: string;
  initialType?: LoanEntry['type'];
  /** Mouvement à modifier. Absent : on en crée un nouveau. */
  entry?: LoanEntry;
  onDone: () => void;
}

export function LoanEntryForm({ balances, owedCents, capCents, initialPersonId, initialType = 'loan', entry, onDone }: Props) {
  const { uid } = useUser();
  const initialPerson = balances.find((b) => b.person.id === initialPersonId);
  const [type, setType] = useState<LoanEntry['type']>(entry?.type ?? initialType);
  const [name, setName] = useState(initialPerson?.person.name ?? '');
  const [amountRaw, setAmountRaw] = useState(
    // Remboursement : on propose tout de suite le solde dû.
    entry
      ? centsToInput(entry.amountCents)
      : initialType === 'repayment' && initialPerson && initialPerson.dueCents > 0
        ? centsToInput(initialPerson.dueCents)
        : '',
  );
  const [date, setDate] = useState(entry?.date ?? todayIso);
  const [note, setNote] = useState(entry?.note ?? '');
  const [error, setError] = useState<string>();

  const existing = findPersonByName(
    balances.map((b) => b.person),
    name,
  );
  const currentDue = balances.find((b) => b.person.id === existing?.id)?.dueCents ?? 0;
  // En modification, on retire d'abord l'ancien montant du solde.
  const dueCents = entry ? currentDue - (entry.type === 'loan' ? entry.amountCents : -entry.amountCents) : currentDue;
  const amountCents = parseAmountToCents(amountRaw);

  // Total dû si ce prêt est enregistré, pour prévenir avant de dépasser le plafond.
  const projectedOwed = owedCents - Math.max(0, currentDue) + Math.max(0, dueCents + (amountCents ?? 0));
  const projectedCap = capStatus(projectedOwed, capCents);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Indique le nom de la personne.');
    if (type === 'repayment' && !existing) return setError("Cette personne n'a pas de prêt enregistré.");
    if (amountCents === null) return setError('Montant invalide.');
    if (!isValidIsoDate(date)) return setError('Date invalide.');
    const input = { type, amountCents, date, note };
    if (entry) updateLoanEntry(uid, entry.id, input);
    else addLoanEntry(uid, existing ? { id: existing.id } : { newName: name }, input);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Segmented label="Type de mouvement" value={type} options={TYPES} onChange={setType} />

      {!entry && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-muted">Personne</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              autoComplete="off"
              placeholder="Prénom"
              className={fieldClass}
            />
          </label>
          {balances.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Personnes déjà enregistrées" role="group">
              {balances.map(({ person }) => (
                <button
                  key={person.id}
                  type="button"
                  aria-pressed={existing?.id === person.id}
                  onClick={() => setName(person.name)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${
                    existing?.id === person.id ? 'border-ink bg-ink text-card' : 'border-line text-muted'
                  }`}
                >
                  {person.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Montant ($)</span>
          <input
            inputMode="decimal"
            value={amountRaw}
            onChange={(e) => setAmountRaw(e.target.value)}
            placeholder="0"
            className={`tabular min-w-0 ${fieldClass}`}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`min-w-0 ${fieldClass}`} />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Note (facultatif)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ex. : billets de concert" className={fieldClass} />
      </label>

      {type === 'loan' && amountCents !== null && projectedCap.exceeded && (
        <p role="status" className="flex gap-2 rounded-2xl bg-brand-yellow/25 p-3 text-sm">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Avec ce prêt, on te devra {formatCad(projectedOwed)}, soit {formatCad(projectedCap.overCents)} au-dessus de ton
            plafond de {formatCad(capCents)}.
          </span>
        </p>
      )}
      {type === 'repayment' && existing && amountCents !== null && amountCents > dueCents && (
        <p role="status" className="rounded-2xl bg-field p-3 text-sm text-muted">
          C'est plus que les {formatCad(Math.max(0, dueCents))} que {existing.name} te doit.
        </p>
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
