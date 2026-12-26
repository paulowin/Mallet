import { deleteDoc, deleteField, doc, getDocs, onSnapshot, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { monthOf } from '../../domain/dates';
import type { ImportRow } from '../../domain/importer';
import type { AccountId, Transaction, TransactionInput } from '../../domain/types';
import { db } from '../firebase';
import { userCol, userDoc } from '../paths';
import { fireAndForget, type LiveResult } from './common';

/** Écoute les transactions d'un mois (tri fait côté client : pas d'index composite requis). */
export function subscribeMonthTransactions(
  uid: string,
  month: string,
  cb: (r: LiveResult<Transaction[]>) => void,
  onError: (e: Error) => void,
): () => void {
  const q = query(userCol(uid, 'transactions'), where('month', '==', month));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) =>
      cb({
        data: snap.docs.map((d) => ({ ...(d.data() as Omit<Transaction, 'id'>), id: d.id })),
        pending: snap.metadata.hasPendingWrites,
      }),
    onError,
  );
}

/** Ajoute une transaction saisie à la main. Retourne son id tout de suite (même hors ligne). */
export function addTransaction(uid: string, input: TransactionInput): string {
  const ref = doc(userCol(uid, 'transactions'));
  const now = Date.now();
  const tx: Omit<Transaction, 'id'> = {
    ...input,
    note: input.note?.trim() || undefined,
    month: monthOf(input.date),
    source: 'manual',
    createdAt: now,
    updatedAt: now,
  };
  fireAndForget(setDoc(ref, tx), "l'ajout de la transaction");
  return ref.id;
}

/** Toutes les transactions, pour repérer les doublons d'un import. */
export async function getAllTransactions(uid: string): Promise<Transaction[]> {
  const snap = await getDocs(userCol(uid, 'transactions'));
  return snap.docs.map((d) => ({ ...(d.data() as Omit<Transaction, 'id'>), id: d.id }));
}

/** Enregistre les lignes choisies d'un relevé. Un lot Firestore est limité à 500 écritures. */
export function importTransactions(uid: string, accountId: AccountId, rows: readonly ImportRow[]): void {
  const now = Date.now();
  for (let i = 0; i < rows.length; i += 400) {
    const batch = writeBatch(db);
    rows.slice(i, i + 400).forEach((r, j) => {
      const tx: Omit<Transaction, 'id'> = {
        kind: r.kind,
        amountCents: r.amountCents,
        date: r.date,
        month: monthOf(r.date),
        categoryId: r.categoryId,
        accountId,
        note: r.description || undefined,
        source: 'import',
        createdAt: now + i + j,
        updatedAt: now,
      };
      batch.set(userDoc(uid, 'transactions', r.id), tx);
    });
    fireAndForget(batch.commit(), "l'import du relevé");
  }
}

export function updateTransaction(uid: string, id: string, input: TransactionInput): void {
  const note = input.note?.trim();
  fireAndForget(
    updateDoc(userDoc(uid, 'transactions', id), {
      kind: input.kind,
      amountCents: input.amountCents,
      // deleteField() retire le champ si on passe d'un compte Wave à un compte en CAD
      originalAmountXof: input.originalAmountXof ?? deleteField(),
      rateUsed: input.rateUsed ?? deleteField(),
      date: input.date,
      month: monthOf(input.date),
      categoryId: input.categoryId,
      accountId: input.accountId,
      note: note || deleteField(),
      updatedAt: Date.now(),
    }),
    'la modification de la transaction',
  );
}

export function deleteTransaction(uid: string, id: string): void {
  fireAndForget(deleteDoc(userDoc(uid, 'transactions', id)), 'la suppression de la transaction');
}
