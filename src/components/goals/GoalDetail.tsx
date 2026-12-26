import { Pencil, Trash2 } from 'lucide-react';
import { deleteGoalEntry } from '../../data/repositories/goals';
import type { GoalProgress } from '../../domain/goals';
import type { GoalEntry } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { formatCad, formatDate, formatDayLabel } from '../../lib/format';
import { GoalBar, goalAdvice } from './GoalCard';

interface Props {
  progress: GoalProgress;
  onAddEntry: () => void;
  onEditEntry: (entry: GoalEntry) => void;
  onEditGoal: () => void;
}

export function GoalDetail({ progress, onAddEntry, onEditEntry, onEditGoal }: Props) {
  const { uid } = useUser();
  const { goal, entries, savedCents, percent, status, dueThisMonthCents } = progress;

  function removeEntry(e: GoalEntry) {
    if (window.confirm(`Supprimer ce mouvement de ${formatCad(e.amountCents)} ?`)) deleteGoalEntry(uid, e.id);
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <p className="tabular">
            <span className="text-2xl font-extrabold">{formatCad(savedCents)}</span>
            <span className="text-sm text-muted"> sur {formatCad(goal.targetCents)}</span>
          </p>
          <p className="tabular font-bold">{percent} %</p>
        </div>
        <GoalBar progress={progress} />
        <p className="tabular mt-3 font-semibold">{goalAdvice(progress)}</p>
        <p className="tabular text-sm text-muted">
          {goal.deadline ? `Avant le ${formatDate(goal.deadline)}.` : 'Sans date limite.'}
          {status === 'active' &&
            (dueThisMonthCents > 0
              ? ` Il reste ${formatCad(dueThisMonthCents)} à verser ce mois-ci.`
              : ' La part de ce mois-ci est versée ✓')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onEditGoal} className="rounded-2xl bg-field py-3 text-sm font-bold">
          Modifier l'objectif
        </button>
        <button type="button" onClick={onAddEntry} className="rounded-2xl bg-ink py-3 text-sm font-bold text-card">
          Ajouter de l'argent
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="py-4 text-center text-muted">Aucun versement pour l'instant.</p>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEditEntry(e)}
                aria-label={`Modifier le mouvement de ${formatCad(e.amountCents)}`}
                className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{e.type === 'deposit' ? 'Versement' : 'Retrait'}</span>
                  <span className="block text-sm text-muted first-letter:uppercase">{formatDayLabel(e.date)}</span>
                </span>
                <span className={`tabular font-bold ${e.type === 'deposit' ? 'text-income' : ''}`}>
                  {e.type === 'deposit' ? '+' : '−'}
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
    </div>
  );
}
