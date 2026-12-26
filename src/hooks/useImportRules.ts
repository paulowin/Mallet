import { useEffect, useState } from 'react';
import { subscribeImportRules } from '../data/repositories/importRules';
import type { ImportRule } from '../domain/types';
import { useUser } from './AuthProvider';

/** Règles d'import en temps réel ; null pendant le chargement. */
export function useImportRules(): { rules: ImportRule[] | null; error?: string } {
  const { uid } = useUser();
  const [rules, setRules] = useState<ImportRule[] | null>(null);
  const [error, setError] = useState<string>();
  useEffect(() => subscribeImportRules(uid, setRules, (e) => setError(e.message)), [uid]);
  return { rules, error };
}
