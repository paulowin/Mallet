import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { watchAuth, type User } from '../data/auth';
import { generateRecurring } from '../data/repositories/recurring';
import { ensureSeeded } from '../data/seed';

type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut'; error?: string }
  | { status: 'signedIn'; user: User };

const AuthContext = createContext<AuthState>({ status: 'loading' });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(
    () =>
      watchAuth(
        (user) => {
          if (user) {
            setState({ status: 'signedIn', user });
            ensureSeeded(user.uid)
              .then(() => generateRecurring(user.uid))
              .catch((e) => console.error('Initialisation des données', e));
          } else {
            setState((s) => (s.status === 'signedOut' ? s : { status: 'signedOut' }));
          }
        },
        (e) => setState({ status: 'signedOut', error: e instanceof Error ? e.message : String(e) }),
      ),
    [],
  );

  // Si l'app reste ouverte d'un mois à l'autre, on ajoute les dépenses fixes au retour au premier plan.
  const uid = state.status === 'signedIn' ? state.user.uid : null;
  useEffect(() => {
    if (!uid) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') generateRecurring(uid).catch((e) => console.error(e));
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [uid]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

/** À utiliser seulement sous l'écran protégé : l'utilisateur est forcément connecté. */
export function useUser(): User {
  const state = useAuth();
  if (state.status !== 'signedIn') throw new Error('useUser appelé sans utilisateur connecté');
  return state.user;
}
