import { collection, doc } from 'firebase/firestore';
import { db } from './firebase';

/** Toutes les données d'un utilisateur vivent sous users/{uid}/… */
export type UserCollection =
  | 'transactions'
  | 'categories'
  | 'depensesFixes'
  | 'prets'
  | 'pretsMouvements'
  | 'objectifs'
  | 'objectifsVersements'
  | 'heures'
  | 'emplois'
  | 'reglesImport'
  | 'parametres';

export const userCol = (uid: string, name: UserCollection) => collection(db, 'users', uid, name);

export const userDoc = (uid: string, name: UserCollection, id: string) => doc(db, 'users', uid, name, id);

export const settingsDoc = (uid: string) => userDoc(uid, 'parametres', 'general');
