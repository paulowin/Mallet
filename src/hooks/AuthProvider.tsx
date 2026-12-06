import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { watchAuth, type User } from '../data/auth';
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
            ensureSeeded(user.uid).catch((e) => console.error('Initialisation des données', e));
          } else {
            setState((s) => (s.status === 'signedOut' ? s : { status: 'signedOut' }));
          }
        },
        (e) => setState({ status: 'signedOut', error: e instanceof Error ? e.message : String(e) }),
      ),
    [],
  );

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
