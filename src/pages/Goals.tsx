import { useCallback, useState } from 'react';
import { GoalCard } from '../components/goals/GoalCard';
import { GoalDetail } from '../components/goals/GoalDetail';
import { GoalEntryForm } from '../components/goals/GoalEntryForm';
import { GoalForm } from '../components/goals/GoalForm';
import { Fab } from '../components/ui/Fab';
import { Sheet } from '../components/ui/Sheet';
import type { GoalEntry } from '../domain/types';
import { useGoals } from '../hooks/useGoals';
import { formatCad } from '../lib/format';

type Mode =
  | { type: 'closed' }
  | { type: 'new' }
  | { type: 'detail'; goalId: string }
  | { type: 'edit'; goalId: string }
  | { type: 'entry'; goalId: string; entry?: GoalEntry };

export function Goals() {
  const { list, totals, loading, error } = useGoals();
  const [mode, setMode] = useState<Mode>({ type: 'closed' });
  const close = useCallback(() => setMode({ type: 'closed' }), []);
  const selected = 'goalId' in mode ? list.find((p) => p.goal.id === mode.goalId) : undefined;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Objectifs</h1>

      <section className="rounded-3xl bg-hero p-5 text-white">
        <p className="text-sm text-white/70">Épargné au total</p>
        <p className="tabular mt-1 text-4xl font-extrabold">{formatCad(totals.savedCents)}</p>
        {totals.monthlyCents > 0 && (
          <p className="tabular mt-3 text-sm text-white/70">
            {totals.dueThisMonthCents > 0 ? (
              <>
                Reste à mettre de côté ce mois-ci :{' '}
                <span className="font-bold text-white">{formatCad(totals.dueThisMonthCents)}</span>
              </>
            ) : (
              'Tout est mis de côté pour ce mois-ci ✓'
            )}
          </p>
        )}
      </section>

      <div className="mt-6">
        {error ? (
          <p role="alert" className="text-expense">
            Erreur de chargement : {error}
          </p>
        ) : loading ? (
          <p className="text-muted">Chargement…</p>
        ) : list.length === 0 ? (
          <p className="rounded-3xl bg-card p-6 text-center text-muted">Aucun objectif. Touche + pour en créer un.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {list.map((p) => (
              <li key={p.goal.id}>
                <GoalCard progress={p} onSelect={() => setMode({ type: 'detail', goalId: p.goal.id })} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-4 pr-20 text-xs text-muted">
        L'argent mis de côté n'est pas une dépense. Il est déduit du « Reste à dépenser » sur l'accueil.
      </p>

      <Fab onClick={() => setMode({ type: 'new' })} label="Nouvel objectif" />

      <Sheet open={mode.type === 'new'} title="Nouvel objectif" onClose={close}>
        <GoalForm onDone={close} />
      </Sheet>
      <Sheet open={mode.type === 'detail' && selected !== undefined} title={selected?.goal.name ?? ''} onClose={close}>
        {selected && (
          <GoalDetail
            progress={selected}
            onAddEntry={() => setMode({ type: 'entry', goalId: selected.goal.id })}
            onEditEntry={(entry) => setMode({ type: 'entry', goalId: selected.goal.id, entry })}
            onEditGoal={() => setMode({ type: 'edit', goalId: selected.goal.id })}
          />
        )}
      </Sheet>
      <Sheet open={mode.type === 'edit' && selected !== undefined} title="Modifier l'objectif" onClose={close}>
        {selected && (
          <GoalForm
            initial={selected}
            onDone={() => setMode({ type: 'detail', goalId: selected.goal.id })}
            onDeleted={close}
          />
        )}
      </Sheet>
      <Sheet open={mode.type === 'entry' && selected !== undefined} title={selected?.goal.name ?? ''} onClose={close}>
        {mode.type === 'entry' && selected && (
          <GoalEntryForm
            progress={selected}
            entry={mode.entry}
            onDone={() => setMode({ type: 'detail', goalId: selected.goal.id })}
          />
        )}
      </Sheet>
    </>
  );
}
