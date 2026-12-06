import { onSnapshot } from 'firebase/firestore';
import type { Category } from '../../domain/types';
import { userCol } from '../paths';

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
