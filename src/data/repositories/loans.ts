import { deleteDoc, deleteField, doc, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import type { LoanEntry, LoanEntryInput, LoanPerson } from '../../domain/types';
import { db } from '../firebase';
import { userCol, userDoc } from '../paths';
import { fireAndForget } from './common';

/*
 * Les personnes sont dans `prets`, leurs mouvements dans `pretsMouvements`
 * (collection à plat) : un seul abonnement suffit pour le total de l'accueil.
 */

export function subscribeLoanPeople(uid: string, cb: (p: LoanPerson[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'prets'),
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Omit<LoanPerson, 'id'>), id: d.id }))),
    onError,
  );
}

export function subscribeLoanEntries(uid: string, cb: (e: LoanEntry[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'pretsMouvements'),
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Omit<LoanEntry, 'id'>), id: d.id }))),
    onError,
  );
}

/** Ajoute un mouvement, en créant la personne au besoin (les deux ensemble ou rien). */
export function addLoanEntry(uid: string, person: { id: string } | { newName: string }, input: LoanEntryInput): void {
  const batch = writeBatch(db);
  const now = Date.now();
  let personId: string;
  if ('id' in person) {
    personId = person.id;
  } else {
    const ref = doc(userCol(uid, 'prets'));
    personId = ref.id;
    batch.set(ref, { name: person.newName.trim(), createdAt: now });
  }
  const entry: Omit<LoanEntry, 'id'> = {
    ...input,
    note: input.note?.trim() || undefined,
    personId,
    createdAt: now,
  };
  batch.set(doc(userCol(uid, 'pretsMouvements')), entry);
  fireAndForget(batch.commit(), "l'ajout du prêt");
}

export function updateLoanEntry(uid: string, id: string, input: LoanEntryInput): void {
  fireAndForget(
    updateDoc(userDoc(uid, 'pretsMouvements', id), {
      type: input.type,
      amountCents: input.amountCents,
      date: input.date,
      note: input.note?.trim() || deleteField(),
    }),
    'la modification du mouvement',
  );
}

export function deleteLoanEntry(uid: string, id: string): void {
  fireAndForget(deleteDoc(userDoc(uid, 'pretsMouvements', id)), 'la suppression du mouvement');
}

/** Supprime la personne et tout son historique. */
export function deleteLoanPerson(uid: string, personId: string, entryIds: readonly string[]): void {
  const batch = writeBatch(db);
  for (const id of entryIds) batch.delete(userDoc(uid, 'pretsMouvements', id));
  batch.delete(userDoc(uid, 'prets', personId));
  fireAndForget(batch.commit(), 'la suppression de la personne');
}
