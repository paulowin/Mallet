import { deleteDoc, deleteField, doc, onSnapshot, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import type { Goal, GoalEntry, GoalEntryInput, GoalInput } from '../../domain/types';
import { db } from '../firebase';
import { userCol, userDoc } from '../paths';
import { fireAndForget } from './common';

/* Les objectifs sont dans `objectifs`, leurs versements et retraits dans `objectifsVersements`. */

export function subscribeGoals(uid: string, cb: (g: Goal[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'objectifs'),
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Omit<Goal, 'id'>), id: d.id }))),
    onError,
  );
}

export function subscribeGoalEntries(uid: string, cb: (e: GoalEntry[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'objectifsVersements'),
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Omit<GoalEntry, 'id'>), id: d.id }))),
    onError,
  );
}

export function addGoal(uid: string, input: GoalInput): void {
  fireAndForget(setDoc(doc(userCol(uid, 'objectifs')), { ...input, createdAt: Date.now() }), "l'ajout de l'objectif");
}

export function updateGoal(uid: string, id: string, input: GoalInput): void {
  fireAndForget(
    updateDoc(userDoc(uid, 'objectifs', id), {
      name: input.name,
      icon: input.icon,
      targetCents: input.targetCents,
      deadline: input.deadline ?? deleteField(),
    }),
    "la modification de l'objectif",
  );
}

/** Supprime l'objectif et tous ses versements. */
export function deleteGoal(uid: string, id: string, entryIds: readonly string[]): void {
  const batch = writeBatch(db);
  for (const entryId of entryIds) batch.delete(userDoc(uid, 'objectifsVersements', entryId));
  batch.delete(userDoc(uid, 'objectifs', id));
  fireAndForget(batch.commit(), "la suppression de l'objectif");
}

export function addGoalEntry(uid: string, goalId: string, input: GoalEntryInput): void {
  fireAndForget(
    setDoc(doc(userCol(uid, 'objectifsVersements')), { ...input, goalId, createdAt: Date.now() }),
    "l'ajout du versement",
  );
}

export function updateGoalEntry(uid: string, id: string, input: GoalEntryInput): void {
  fireAndForget(updateDoc(userDoc(uid, 'objectifsVersements', id), { ...input }), 'la modification du versement');
}

export function deleteGoalEntry(uid: string, id: string): void {
  fireAndForget(deleteDoc(userDoc(uid, 'objectifsVersements', id)), 'la suppression du versement');
}
