import { monthDiff, monthOf, parseIsoDate, todayIso, toIsoDate } from './dates';
import type { Goal, GoalEntry } from './types';

/**
 * - reached : montant atteint
 * - overdue : la date limite est arrivée et il manque de l'argent
 * - active : date limite à venir
 * - open : pas de date limite
 */
export type GoalStatus = 'reached' | 'overdue' | 'active' | 'open';

export interface GoalProgress {
  goal: Goal;
  /** Du plus récent au plus ancien. */
  entries: GoalEntry[];
  savedCents: number;
  /** Ce qui manque encore (0 si atteint). */
  remainingCents: number;
  /** Pourcentage entier de 0 à 100 ; 100 seulement si l'objectif est vraiment atteint. */
  percent: number;
  status: GoalStatus;
  /** Mois où on peut encore épargner, mois en cours compris (0 si pas de date ou date passée). */
  monthsLeft: number;
  /** À mettre de côté chaque mois pour y arriver à temps (0 si sans objet). */
  monthlyCents: number;
  /** Ce qu'il reste à verser ce mois-ci sur ce montant mensuel. */
  dueThisMonthCents: number;
}

/**
 * Nombre de mois civils où on peut encore épargner avant la date limite, mois en cours compris.
 * L'argent doit être là AVANT la date : pour le 1er mars, février est le dernier mois utile.
 */
export function savingMonthsLeft(deadline: string, today: string): number {
  if (today >= deadline) return 0;
  const d = parseIsoDate(deadline);
  const lastDay = toIsoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  return monthDiff(monthOf(today), monthOf(lastDay)) + 1;
}

export function goalProgress(goal: Goal, allEntries: readonly GoalEntry[], today: string = todayIso()): GoalProgress {
  const entries = allEntries
    .filter((e) => e.goalId === goal.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const thisMonth = monthOf(today);
  let savedCents = 0;
  let savedThisMonth = 0;
  for (const e of entries) {
    const signed = e.type === 'deposit' ? e.amountCents : -e.amountCents;
    savedCents += signed;
    if (monthOf(e.date) === thisMonth) savedThisMonth += signed;
  }

  const remainingCents = Math.max(0, goal.targetCents - savedCents);
  const ratio = goal.targetCents > 0 ? savedCents / goal.targetCents : 0;
  const percent = Math.min(100, Math.max(0, Math.floor(ratio * 100)));
  const monthsLeft = goal.deadline ? savingMonthsLeft(goal.deadline, today) : 0;

  let status: GoalStatus;
  if (remainingCents === 0) status = 'reached';
  else if (!goal.deadline) status = 'open';
  else status = monthsLeft > 0 ? 'active' : 'overdue';

  let monthlyCents = 0;
  let dueThisMonthCents = 0;
  if (status === 'active') {
    // Calculé sur l'épargne du début du mois : verser sa part ne fait pas bouger le montant mensuel.
    const missingAtMonthStart = Math.max(0, goal.targetCents - (savedCents - savedThisMonth));
    monthlyCents = Math.ceil(missingAtMonthStart / monthsLeft);
    dueThisMonthCents = Math.min(remainingCents, Math.max(0, monthlyCents - savedThisMonth));
  }

  return { goal, entries, savedCents, remainingCents, percent, status, monthsLeft, monthlyCents, dueThisMonthCents };
}

/** Objectifs datés d'abord (le plus proche en premier), puis sans date ; les atteints à la fin. */
export function allGoalProgress(
  goals: readonly Goal[],
  entries: readonly GoalEntry[],
  today: string = todayIso(),
): GoalProgress[] {
  const rank = (p: GoalProgress) => (p.status === 'reached' ? 2 : p.goal.deadline ? 0 : 1);
  return goals
    .map((g) => goalProgress(g, entries, today))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.goal.deadline ?? '').localeCompare(b.goal.deadline ?? '') ||
        a.goal.createdAt - b.goal.createdAt,
    );
}

/** Argent mis de côté pendant un mois, retraits déduits. Négatif si on a plus retiré que versé. */
export function savedInMonth(entries: readonly GoalEntry[], month: string): number {
  return entries
    .filter((e) => monthOf(e.date) === month)
    .reduce((sum, e) => sum + (e.type === 'deposit' ? e.amountCents : -e.amountCents), 0);
}

export interface GoalTotals {
  savedCents: number;
  monthlyCents: number;
  dueThisMonthCents: number;
}

export function goalTotals(list: readonly GoalProgress[]): GoalTotals {
  return list.reduce(
    (t, p) => ({
      savedCents: t.savedCents + p.savedCents,
      monthlyCents: t.monthlyCents + p.monthlyCents,
      dueThisMonthCents: t.dueThisMonthCents + p.dueThisMonthCents,
    }),
    { savedCents: 0, monthlyCents: 0, dueThisMonthCents: 0 },
  );
}
