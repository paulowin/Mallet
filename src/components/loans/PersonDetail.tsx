import { Pencil, Trash2 } from 'lucide-react';
import { deleteLoanEntry, deleteLoanPerson } from '../../data/repositories/loans';
import type { PersonBalance } from '../../domain/loans';
import type { LoanEntry } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { formatCad, formatDayLabel } from '../../lib/format';

interface Props {
  balance: PersonBalance;
  onAdd: (type: LoanEntry['type']) => void;
  onEdit: (entry: LoanEntry) => void;
  onDeleted: () => void;
}

/** Historique d'une personne : prêts, remboursements et solde. */
export function PersonDetail({ balance, onAdd, onEdit, onDeleted }: Props) {
  const { uid } = useUser();
  const { person, entries, lentCents, repaidCents, dueCents } = balance;

  function removeEntry(e: LoanEntry) {
    if (window.confirm(`Supprimer ce mouvement de ${formatCad(e.amountCents)} ?`)) deleteLoanEntry(uid, e.id);
  }

  function removePerson() {
    if (!window.confirm(`Supprimer ${person.name} et tout son historique ? C'est définitif.`)) return;
    deleteLoanPerson(
      uid,
      person.id,
      entries.map((e) => e.id),
    );
    onDeleted();
  }

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Prêté" value={formatCad(lentCents)} />
        <Stat label="Remboursé" value={formatCad(repaidCents)} />
        <Stat label={dueCents < 0 ? 'Trop reçu' : 'Solde dû'} value={formatCad(Math.abs(dueCents))} strong />
      </dl>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onAdd('loan')} className="rounded-2xl bg-field py-3 text-sm font-bold">
          Nouveau prêt
        </button>
        <button type="button" onClick={() => onAdd('repayment')} className="rounded-2xl bg-ink py-3 text-sm font-bold text-card">
          Remboursement
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="py-4 text-center text-muted">Aucun mouvement.</p>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(e)}
                aria-label={`Modifier le mouvement de ${formatCad(e.amountCents)}`}
                className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{e.type === 'loan' ? 'Prêt' : 'Remboursement'}</span>
                  <span className="block truncate text-sm text-muted">
                    <span className="inline-block first-letter:uppercase">{formatDayLabel(e.date)}</span>
                    {e.note && ` · ${e.note}`}
                  </span>
                </span>
                <span className={`tabular font-bold ${e.type === 'loan' ? '' : 'text-income'}`}>
                  {e.type === 'loan' ? '' : '−'}
                  {formatCad(e.amountCents)}
                </span>
                <Pencil size={16} className="shrink-0 text-muted" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => removeEntry(e)}
                aria-label={`Supprimer le mouvement de ${formatCad(e.amountCents)}`}
                className="-mr-2 p-2 text-muted"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={removePerson} className="py-2 text-sm font-semibold text-expense">
        Supprimer {person.name}
      </button>
    </div>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl px-1 py-3 ${strong ? 'bg-ink text-card' : 'bg-field'}`}>
      <dt className={`text-xs ${strong ? 'opacity-70' : 'text-muted'}`}>{label}</dt>
      <dd className="tabular mt-0.5 text-sm font-bold">{value}</dd>
    </div>
  );
}
