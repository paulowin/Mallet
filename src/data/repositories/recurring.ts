import { deleteDoc, doc, getDocs, onSnapshot, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { addMonths, currentMonth } from '../../domain/dates';
import { buildOccurrence, monthsToGenerate, occurrenceId } from '../../domain/recurring';
import type { Recurring, RecurringInput } from '../../domain/types';
import { db } from '../firebase';
import { userCol, userDoc } from '../paths';
import { fireAndForget } from './common';

export function subscribeRecurring(uid: string, cb: (list: Recurring[]) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    userCol(uid, 'depensesFixes'),
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as Omit<Recurring, 'id'>), id: d.id }));
      list.sort((a, b) => a.createdAt - b.createdAt || a.label.localeCompare(b.label));
      cb(list);
    },
    onError,
  );
}

/** Nouvelle dépense fixe : elle commence à être ajoutée à partir du mois courant. */
export function addRecurring(uid: string, input: RecurringInput): void {
  const ref = doc(userCol(uid, 'depensesFixes'));
  const rec: Omit<Recurring, 'id'> = {
    ...input,
    active: true,
    lastGeneratedMonth: addMonths(currentMonth(), -1),
    createdAt: Date.now(),
  };
  fireAndForget(setDoc(ref, rec), "l'ajout de la dépense fixe");
  generateRecurring(uid);
}

/** Les modifications s'appliquent aux prochains mois, pas aux transactions déjà ajoutées. */
export function updateRecurring(uid: string, id: string, input: RecurringInput): void {
  fireAndForget(updateDoc(userDoc(uid, 'depensesFixes', id), { ...input }), 'la modification de la dépense fixe');
}

/**
 * Réactiver ne rattrape pas les mois où la dépense était désactivée :
 * elle reprend au mois courant.
 */
export function setRecurringActive(uid: string, id: string, active: boolean): void {
  const changes = active ? { active, lastGeneratedMonth: addMonths(currentMonth(), -1) } : { active };
  fireAndForget(updateDoc(userDoc(uid, 'depensesFixes', id), changes), 'la mise à jour de la dépense fixe');
  if (active) generateRecurring(uid);
}

/** Supprime le modèle ; les transactions déjà ajoutées restent. */
export function deleteRecurring(uid: string, id: string): void {
  fireAndForget(deleteDoc(userDoc(uid, 'depensesFixes', id)), 'la suppression de la dépense fixe');
}

/**
 * Ajoute les transactions des dépenses fixes dues jusqu'au mois courant.
 * Appelé à l'ouverture de l'app et quand elle revient au premier plan.
 * Fonctionne hors ligne grâce au cache ; les identifiants fixes évitent les doublons.
 */
export async function generateRecurring(uid: string, month: string = currentMonth()): Promise<number> {
  const snap = await getDocs(userCol(uid, 'depensesFixes'));
  const batch = writeBatch(db);
  const now = Date.now();
  let created = 0;
  let touched = false;

  for (const d of snap.docs) {
    const rec = { ...(d.data() as Omit<Recurring, 'id'>), id: d.id };
    if (!rec.active || rec.lastGeneratedMonth >= month) continue;
    for (const m of monthsToGenerate(rec, month)) {
      batch.set(userDoc(uid, 'transactions', occurrenceId(rec.id, m)), buildOccurrence(rec, m, now));
      created++;
    }
    batch.update(d.ref, { lastGeneratedMonth: month });
    touched = true;
  }

  if (touched) fireAndForget(batch.commit(), "l'ajout des dépenses fixes");
  return created;
}
