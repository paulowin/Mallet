import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { isStandalone } from '../lib/device';
import { auth } from './firebase';

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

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
