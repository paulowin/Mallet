/**
 * Initialisation Firebase. Seul point d'entrée du SDK, avec data/auth.ts et data/repositories.
 * Firestore utilise un cache persistant (IndexedDB) : l'app fonctionne hors ligne
 * et synchronise les écritures en attente au retour du réseau.
 */
import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

const env = import.meta.env;

const useEmulators = env.VITE_USE_EMULATORS === 'true';

/**
 * En ligne, la page de connexion passe par le domaine de l'app (voir vercel.json) :
 * Safari bloque la connexion quand elle vient d'un autre domaine.
 */
const isOnline = env.PROD && window.location.protocol === 'https:';

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || (useEmulators ? 'demo-key' : ''),
  authDomain: isOnline
    ? window.location.host
    : env.VITE_FIREBASE_AUTH_DOMAIN || (useEmulators ? 'demo-mallet.firebaseapp.com' : ''),
  projectId: env.VITE_FIREBASE_PROJECT_ID || (useEmulators ? 'demo-mallet' : ''),
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

/** Faux si .env.local est absent ou incomplet : l'écran de connexion l'explique. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.authDomain,
);

export const app = initializeApp(isFirebaseConfigured ? firebaseConfig : { apiKey: 'missing', projectId: 'missing' });

export const auth = initializeAuth(app, {
  persistence: indexedDBLocalPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});
auth.languageCode = 'fr';

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  // Les champs optionnels absents (note, taux…) ne sont pas envoyés au lieu de faire planter l'écriture.
  ignoreUndefinedProperties: true,
});

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
