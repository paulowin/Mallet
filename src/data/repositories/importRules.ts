import { deleteDoc, deleteField, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import type { ImportRule, ImportRuleInput } from '../../domain/types';
import { userCol, userDoc } from '../paths';
import { fireAndForget } from './common';

export function subscribeImportRules(uid: string, cb: (r: ImportRule[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'reglesImport'),
    (snap) =>
      cb(
        snap.docs
          .map((d) => ({ ...(d.data() as Omit<ImportRule, 'id'>), id: d.id }))
          .sort((a, b) => a.createdAt - b.createdAt),
      ),
    onError,
  );
}

export function addImportRule(uid: string, input: ImportRuleInput): void {
  fireAndForget(setDoc(doc(userCol(uid, 'reglesImport')), { ...input, createdAt: Date.now() }), "l'ajout de la règle");
}

export function updateImportRule(uid: string, id: string, input: ImportRuleInput): void {
  fireAndForget(
    updateDoc(userDoc(uid, 'reglesImport', id), {
      keywords: input.keywords,
      action: input.action,
      categoryId: input.categoryId ?? deleteField(),
    }),
    'la modification de la règle',
  );
}

export function deleteImportRule(uid: string, id: string): void {
  fireAndForget(deleteDoc(userDoc(uid, 'reglesImport', id)), 'la suppression de la règle');
}
