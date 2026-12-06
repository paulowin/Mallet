import { useEffect, useState } from 'react';
import { subscribeMonthTransactions } from '../data/repositories/transactions';
import type { Transaction } from '../domain/types';
import { useUser } from './AuthProvider';

interface State {
  transactions: Transaction[];
  loading: boolean;
  pending: boolean;
  error?: string;
}

export function useMonthTransactions(month: string): State {
  const { uid } = useUser();
  const [state, setState] = useState<State>({ transactions: [], loading: true, pending: false });

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    return subscribeMonthTransactions(
      uid,
      month,
      ({ data, pending }) => setState({ transactions: data, loading: false, pending }),
      (e) => setState((s) => ({ ...s, loading: false, error: e.message })),
    );
  }, [uid, month]);

  return state;
}
