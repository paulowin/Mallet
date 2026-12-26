import { useEffect, useMemo, useState } from 'react';
import { subscribeLoanEntries, subscribeLoanPeople } from '../data/repositories/loans';
import { capStatus, personBalances, totalOwedCents } from '../domain/loans';
import type { LoanEntry, LoanPerson } from '../domain/types';
import { useUser } from './AuthProvider';
import { useSharedData } from './DataProvider';

/** Prêts en temps réel : soldes par personne, total dû et état du plafond. */
export function useLoans() {
  const { uid } = useUser();
  const { settings } = useSharedData();
  const [people, setPeople] = useState<LoanPerson[] | null>(null);
  const [entries, setEntries] = useState<LoanEntry[] | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => subscribeLoanPeople(uid, setPeople, (e) => setError(e.message)), [uid]);
  useEffect(() => subscribeLoanEntries(uid, setEntries, (e) => setError(e.message)), [uid]);

  return useMemo(() => {
    const balances = personBalances(people ?? [], entries ?? []);
    const owedCents = totalOwedCents(balances);
    return {
      people: people ?? [],
      balances,
      owedCents,
      capCents: settings.loanCapCents,
      cap: capStatus(owedCents, settings.loanCapCents),
      loading: !error && (people === null || entries === null),
      error,
    };
  }, [people, entries, settings.loanCapCents, error]);
}
