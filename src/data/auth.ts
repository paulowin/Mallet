import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

/** Vrai quand l'app est lancée depuis l'écran d'accueil de l'iPhone (mode PWA). */
function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Popup sur ordinateur et dans Safari ; redirection dans la PWA installée,
 * où les popups ne reviennent pas vers l'app.
 */
export async function signInWithGoogle(): Promise<void> {
  if (isStandalone()) await signInWithRedirect(auth, provider);
  else await signInWithPopup(auth, provider);
}

export function signOut(): Promise<void> {
  return fbSignOut(auth);
}

/** Récupère le résultat d'une redirection éventuelle, puis écoute l'état de connexion. */
export function watchAuth(callback: (user: User | null) => void, onError: (e: unknown) => void): () => void {
  getRedirectResult(auth).catch(onError);
  return onAuthStateChanged(auth, callback);
}

export type { User };
