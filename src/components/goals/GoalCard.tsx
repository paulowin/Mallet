import type { GoalProgress } from '../../domain/goals';
import { formatCad, formatDate } from '../../lib/format';

export function GoalBar({ progress }: { progress: GoalProgress }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-label={`Progression de ${progress.goal.name}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress.percent}
    >
      <div
        className={`h-full rounded-full ${progress.status === 'overdue' ? 'bg-expense' : 'bg-brand-teal'}`}
        style={{ width: `${progress.percent}%` }}
      />
    </div>
  );
}

/** Phrase qui dit quoi faire pour cet objectif. */
export function goalAdvice(p: GoalProgress): string {
  switch (p.status) {
    case 'reached':
      return 'Objectif atteint 🎉';
    case 'open':
      return `Il manque ${formatCad(p.remainingCents)}`;
    case 'overdue':
      return `Date passée, il manque ${formatCad(p.remainingCents)}`;
    case 'active':
      return p.monthsLeft === 1
        ? `${formatCad(p.monthlyCents)} à mettre de côté ce mois-ci`
        : `${formatCad(p.monthlyCents)} par mois pendant ${p.monthsLeft} mois`;
  }
}

export function GoalCard({ progress, onSelect }: { progress: GoalProgress; onSelect: () => void }) {
  const { goal, savedCents, percent, status } = progress;
  return (
    <button type="button" onClick={onSelect} className="w-full rounded-3xl bg-card p-4 text-left">
      <span className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-field text-xl" aria-hidden>
          {goal.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{goal.name}</span>
          <span className="block text-sm text-muted">
            {goal.deadline ? `Avant le ${formatDate(goal.deadline)}` : 'Sans date limite'}
          </span>
        </span>
        <span className="tabular shrink-0 text-lg font-extrabold">{percent} %</span>
      </span>
      <span className="mt-3 block">
        <GoalBar progress={progress} />
      </span>
      <span className="tabular mt-2 block text-sm text-muted">
        {formatCad(savedCents)} sur {formatCad(goal.targetCents)}
      </span>
      <span
        className={`tabular mt-1 block text-sm font-semibold ${
          status === 'reached' ? 'text-income' : status === 'overdue' ? 'text-expense' : ''
        }`}
      >
        {goalAdvice(progress)}
      </span>
    </button>
  );
}
