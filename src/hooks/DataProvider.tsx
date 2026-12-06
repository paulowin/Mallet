import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { subscribeCategories } from '../data/repositories/categories';
import { subscribeSettings } from '../data/repositories/settings';
import { DEFAULT_SETTINGS } from '../domain/defaults';
import type { Category, Settings } from '../domain/types';
import { useUser } from './AuthProvider';

interface SharedData {
  categories: Category[];
  categoryById: Map<string, Category>;
  settings: Settings;
}

const DataContext = createContext<SharedData | null>(null);

/** Données lues partout (catégories, paramètres) : un seul abonnement pour toute l'app. */
export function DataProvider({ children }: { children: ReactNode }) {
  const { uid } = useUser();
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => subscribeCategories(uid, setCategories, (e) => console.error(e)), [uid]);
  useEffect(() => subscribeSettings(uid, setSettings, (e) => console.error(e)), [uid]);

  const value = useMemo(
    () => ({ categories, settings, categoryById: new Map(categories.map((c) => [c.id, c])) }),
    [categories, settings],
  );
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useSharedData(): SharedData {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useSharedData doit être utilisé dans <DataProvider>');
  return ctx;
}
