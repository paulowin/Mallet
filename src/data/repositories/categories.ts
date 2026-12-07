import { deleteField, onSnapshot, updateDoc } from 'firebase/firestore';
import type { Category } from '../../domain/types';
import { userCol, userDoc } from '../paths';
import { fireAndForget } from './common';

/** Définit le budget mensuel d'une catégorie ; null le retire. */
export function setCategoryBudget(uid: string, categoryId: string, cents: number | null): void {
  fireAndForget(
    updateDoc(userDoc(uid, 'categories', categoryId), { monthlyBudgetCents: cents ?? deleteField() }),
    'la mise à jour du budget',
  );
}

export function subscribeCategories(
  uid: string,
  cb: (categories: Category[]) => void,
  onError: (e: Error) => void,
): () => void {
  return onSnapshot(
    userCol(uid, 'categories'),
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Category, 'id'>), id: d.id }));
      list.sort((a, b) => a.order - b.order);
      cb(list);
    },
    onError,
  );
}
