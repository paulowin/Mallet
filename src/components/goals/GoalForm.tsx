import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addGoal, deleteGoal, updateGoal } from '../../data/repositories/goals';
import { isValidIsoDate, todayIso } from '../../domain/dates';
import type { GoalProgress } from '../../domain/goals';
import { centsToInput, parseAmountToCents } from '../../domain/money';
import { useUser } from '../../hooks/AuthProvider';

const ICONS = ['🎯', '🎓', '✈️', '🛟', '💻', '📱', '🚗', '🏠', '🎁', '🎉'];
const fieldClass = 'rounded-2xl bg-field px-4 py-3 outline-none';

interface Props {
  /** Objectif à modifier. Absent : on en crée un nouveau. */
  initial?: GoalProgress;
  onDone: () => void;
  onDeleted?: () => void;
}

export function GoalForm({ initial, onDone, onDeleted }: Props) {
  const { uid } = useUser();
  const goal = initial?.goal;
  const [name, setName] = useState(goal?.name ?? '');
  const [icon, setIcon] = useState(goal?.icon ?? ICONS[0]!);
  const [targetRaw, setTargetRaw] = useState(goal ? centsToInput(goal.targetCents) : '');
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [error, setError] = useState<string>();

  function submit(e: FormEvent) {
    e.preventDefault();
    const targetCents = parseAmountToCents(targetRaw);
    if (!name.trim()) return setError("Donne un nom à l'objectif.");
    if (targetCents === null) return setError('Montant invalide.');
    if (deadline && !isValidIsoDate(deadline)) return setError('Date invalide.');
    if (deadline && deadline !== goal?.deadline && deadline <= todayIso()) {
      return setError('Choisis une date limite dans le futur.');
    }
    const input = { name: name.trim(), icon, targetCents, deadline: deadline || undefined };
    if (goal) updateGoal(uid, goal.id, input);
    else addGoal(uid, input);
    onDone();
  }

  function remove() {
    if (!initial) return;
    if (!window.confirm(`Supprimer « ${initial.goal.name} » et tous ses versements ? C'est définitif.`)) return;
    deleteGoal(
      uid,
      initial.goal.id,
      initial.entries.map((e) => e.id),
    );
    onDeleted?.();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Nom</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Ex. : nouvel ordinateur"
          className={fieldClass}
        />
      </label>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Icône</span>
        <div className="grid grid-cols-5 gap-2" role="group" aria-label="Icône">
          {ICONS.map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`Icône ${i}`}
              aria-pressed={icon === i}
              onClick={() => setIcon(i)}
              className={`rounded-2xl border-2 bg-field py-2 text-xl ${icon === i ? 'border-ink' : 'border-transparent'}`}
            >
              {i}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Montant à atteindre ($)</span>
        <input
          inputMode="decimal"
          value={targetRaw}
          onChange={(e) => setTargetRaw(e.target.value)}
          placeholder="0"
          className={`tabular ${fieldClass}`}
        />
      </label>

      <div className="flex flex-col gap-1">
        <label htmlFor="goal-deadline" className="text-sm font-semibold text-muted">
          Avant le (facultatif)
        </label>
        <div className="flex gap-2">
          <input
            id="goal-deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className={`min-w-0 flex-1 ${fieldClass}`}
          />
          {deadline && (
            <button type="button" onClick={() => setDeadline('')} className="rounded-2xl bg-field px-4 text-sm font-semibold">
              Sans date
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-expense">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {goal && (
          <button
            type="button"
            onClick={remove}
            className="flex items-center gap-1 rounded-2xl bg-expense/10 px-4 py-3 font-semibold text-expense"
          >
            <Trash2 size={18} /> Supprimer
          </button>
        )}
        <button type="submit" className="flex-1 rounded-2xl bg-ink py-3 font-bold text-card">
          {goal ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  );
}
