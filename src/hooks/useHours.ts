import { useEffect, useMemo, useState } from 'react';
import { subscribeJobs, subscribeWorkEntries } from '../data/repositories/hours';
import { weekSummary } from '../domain/hours';
import type { BreakPeriod, Job, WorkEntry } from '../domain/types';
import { useUser } from './AuthProvider';
import { useSharedData } from './DataProvider';

const NO_BREAKS: BreakPeriod[] = [];

/** Emplois et heures en temps réel, avec le bilan de la semaine qui contient `date`. */
export function useHours(date: string) {
  const { uid } = useUser();
  const { settings } = useSharedData();
  const breaks = settings.breakPeriods ?? NO_BREAKS;
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [entries, setEntries] = useState<WorkEntry[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => subscribeJobs(uid, setJobs, (e) => setError(e.message)), [uid]);
  useEffect(() => subscribeWorkEntries(uid, setEntries, (e) => setError(e.message)), [uid]);

  return useMemo(
    () => ({
      jobs: jobs ?? [],
      entries: entries ?? [],
      breaks,
      week: weekSummary(date, entries ?? [], jobs ?? [], breaks),
      loading: !error && (jobs === null || entries === null),
      error,
    }),
    [jobs, entries, breaks, date, error],
  );
}
