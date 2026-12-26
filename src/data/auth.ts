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
 * Si le navigateur bloque la popup, on passe aussi par la redirection. Elle ne marche que
 * si la page de connexion est sur le même domaine que l'app, donc pas sur localhost.
 */
export async function signInWithGoogle(): Promise<void> {
  if (isStandalone()) return signInWithRedirect(auth, provider);
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    const blocked = (e as { code?: string }).code === 'auth/popup-blocked';
    if (!blocked || auth.config.authDomain !== window.location.host) throw e;
    await signInWithRedirect(auth, provider);
  }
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
