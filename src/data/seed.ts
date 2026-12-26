import { arrayUnion, getDoc, writeBatch } from 'firebase/firestore';
import { addMonths, currentMonth } from '../domain/dates';
import {
  CUT_CARD_PAYMENT_KEYWORD,
  DEFAULT_CATEGORIES,
  DEFAULT_GOALS,
  DEFAULT_IMPORT_RULES,
  DEFAULT_RECURRING,
  DEFAULT_SETTINGS,
  SEED_VERSION,
} from '../domain/defaults';
import { db } from './firebase';
import { settingsDoc, userDoc } from './paths';

/**
 * Crée les données par défaut au premier lancement, puis à chaque nouvelle version
 * de SEED_VERSION. Les identifiants sont fixes, donc relancer ne crée pas de doublon.
 * Hors ligne et sans cache, on ne fait rien : on réessaiera au prochain lancement.
 */
export async function ensureSeeded(uid: string): Promise<void> {
  const ref = settingsDoc(uid);
  const cardRuleRef = userDoc(uid, 'reglesImport', 'paiement-carte');
  let snap;
  let cardRule;
  try {
    [snap, cardRule] = await Promise.all([getDoc(ref), getDoc(cardRuleRef)]);
  } catch {
    return; // hors ligne au tout premier lancement
  }
  const current = snap.exists() ? Number(snap.get('seedVersion') ?? 0) : 0;
  if (current >= SEED_VERSION) return;
  if (!snap.exists() && snap.metadata.fromCache) return;

  const batch = writeBatch(db);
  if (current < 1) {
    for (const c of DEFAULT_CATEGORIES) batch.set(userDoc(uid, 'categories', c.id), c, { merge: true });
    batch.set(ref, { ...DEFAULT_SETTINGS, createdAt: Date.now() }, { merge: true });
  }
  if (current < 2) {
    // Commence au mois courant : on ne rajoute pas les mois passés.
    const lastGeneratedMonth = addMonths(currentMonth(), -1);
    DEFAULT_RECURRING.forEach(({ id, ...rec }, i) =>
      batch.set(
        userDoc(uid, 'depensesFixes', id),
        { ...rec, active: true, lastGeneratedMonth, createdAt: Date.now() + i },
        { merge: true },
      ),
    );
  }
  if (current < 3) {
    DEFAULT_GOALS.forEach(({ id, ...goal }, i) =>
      batch.set(userDoc(uid, 'objectifs', id), { ...goal, createdAt: Date.now() + i }, { merge: true }),
    );
  }
  if (current < 4) {
    DEFAULT_IMPORT_RULES.forEach(({ id, ...rule }, i) =>
      batch.set(userDoc(uid, 'reglesImport', id), { ...rule, createdAt: Date.now() + i }, { merge: true }),
    );
  }
  // Règle supprimée ou changée par l'utilisateur : on n'y touche pas.
  if (current === 4 && cardRule.exists() && cardRule.get('action') === 'ignore') {
    batch.update(cardRuleRef, { keywords: arrayUnion(CUT_CARD_PAYMENT_KEYWORD) });
  }
  batch.set(ref, { seedVersion: SEED_VERSION }, { merge: true });
  await batch.commit();
}
