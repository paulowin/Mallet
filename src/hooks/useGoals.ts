import { useEffect, useMemo, useState } from 'react';
import { subscribeGoalEntries, subscribeGoals } from '../data/repositories/goals';
import { allGoalProgress, goalTotals } from '../domain/goals';
import type { Goal, GoalEntry } from '../domain/types';
import { useUser } from './AuthProvider';

/** Objectifs d'épargne en temps réel, avec leur progression. */
export function useGoals() {
  const { uid } = useUser();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [entries, setEntries] = useState<GoalEntry[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => subscribeGoals(uid, setGoals, (e) => setError(e.message)), [uid]);
  useEffect(() => subscribeGoalEntries(uid, setEntries, (e) => setError(e.message)), [uid]);

  return useMemo(() => {
    const list = allGoalProgress(goals ?? [], entries ?? []);
    return { list, entries: entries ?? [], totals: goalTotals(list), loading: !error && (goals === null || entries === null), error };
  }, [goals, entries, error]);
}
