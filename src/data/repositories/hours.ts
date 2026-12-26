import { deleteDoc, deleteField, doc, onSnapshot, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import type { Job, JobInput, WorkEntry, WorkEntryInput } from '../../domain/types';
import { db } from '../firebase';
import { userCol, userDoc } from '../paths';
import { fireAndForget } from './common';

export function subscribeJobs(uid: string, cb: (j: Job[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'emplois'),
    (snap) =>
      cb(
        snap.docs
          .map((d) => ({ ...(d.data() as Omit<Job, 'id'>), id: d.id }))
          .sort((a, b) => a.createdAt - b.createdAt),
      ),
    onError,
  );
}

export function subscribeWorkEntries(uid: string, cb: (e: WorkEntry[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'heures'),
    (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Omit<WorkEntry, 'id'>), id: d.id }))),
    onError,
  );
}

export function addJob(uid: string, input: JobInput): void {
  fireAndForget(setDoc(doc(userCol(uid, 'emplois')), { ...input, createdAt: Date.now() }), "l'ajout de l'emploi");
}

export function updateJob(uid: string, id: string, input: JobInput): void {
  fireAndForget(updateDoc(userDoc(uid, 'emplois', id), { ...input }), "la modification de l'emploi");
}

/** Supprime l'emploi et toutes ses heures. Un lot Firestore est limité à 500 écritures. */
export function deleteJob(uid: string, id: string, entryIds: readonly string[]): void {
  for (let i = 0; i < entryIds.length; i += 400) {
    const batch = writeBatch(db);
    for (const entryId of entryIds.slice(i, i + 400)) batch.delete(userDoc(uid, 'heures', entryId));
    fireAndForget(batch.commit(), 'la suppression des heures');
  }
  fireAndForget(deleteDoc(userDoc(uid, 'emplois', id)), "la suppression de l'emploi");
}

export function addWorkEntry(uid: string, input: WorkEntryInput): void {
  fireAndForget(
    setDoc(doc(userCol(uid, 'heures')), { ...input, note: input.note?.trim() || undefined, createdAt: Date.now() }),
    "l'ajout des heures",
  );
}

export function updateWorkEntry(uid: string, id: string, input: WorkEntryInput): void {
  fireAndForget(
    updateDoc(userDoc(uid, 'heures', id), {
      jobId: input.jobId,
      date: input.date,
      minutes: input.minutes,
      note: input.note?.trim() || deleteField(),
    }),
    'la modification des heures',
  );
}

export function deleteWorkEntry(uid: string, id: string): void {
  fireAndForget(deleteDoc(userDoc(uid, 'heures', id)), 'la suppression des heures');
}
