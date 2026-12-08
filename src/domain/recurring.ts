import { addMonths, daysInMonth, monthDiff } from './dates';
import type { Recurring, Transaction } from './types';

/** Vrai si la dépense tombe ce mois-là selon son cycle. */
export function isDueMonth(rec: Pick<Recurring, 'everyNMonths' | 'startMonth'>, month: string): boolean {
  const diff = monthDiff(rec.startMonth, month);
  const every = Math.max(1, rec.everyNMonths);
  return ((diff % every) + every) % every === 0;
}

/** Garde-fou : on ne rattrape jamais plus de 24 mois d'un coup. */
const MAX_CATCH_UP = 24;

/** Mois à générer entre le dernier mois traité (exclu) et le mois courant (inclus). */
export function monthsToGenerate(
  rec: Pick<Recurring, 'everyNMonths' | 'startMonth' | 'lastGeneratedMonth' | 'active'>,
  current: string,
): string[] {
  if (!rec.active) return [];
  const months: string[] = [];
  const gap = Math.min(monthDiff(rec.lastGeneratedMonth, current), MAX_CATCH_UP);
  for (let i = gap - 1; i >= 0; i--) {
    const m = addMonths(current, -i);
    if (isDueMonth(rec, m)) months.push(m);
  }
  return months;
}

/** Prochain mois où la dépense sera ajoutée. */
export function nextDueMonth(rec: Pick<Recurring, 'everyNMonths' | 'startMonth' | 'lastGeneratedMonth'>): string {
  let m = addMonths(rec.lastGeneratedMonth, 1);
  while (!isDueMonth(rec, m)) m = addMonths(m, 1);
  return m;
}

/** Coût ramené au mois (OPUS 251 $ tous les 4 mois → 62,75 $). */
export function monthlyEquivalentCents(rec: Pick<Recurring, 'amountCents' | 'everyNMonths'>): number {
  return Math.round(rec.amountCents / Math.max(1, rec.everyNMonths));
}

/** Identifiant fixe : générer deux fois le même mois (deux appareils) donne le même document. */
export function occurrenceId(recurringId: string, month: string): string {
  return `rec_${recurringId}_${month}`;
}

/** Date de la dépense : le jour choisi, ramené au dernier jour du mois si besoin (31 → 28 février). */
export function occurrenceDate(month: string, dayOfMonth: number): string {
  const day = Math.min(Math.max(1, dayOfMonth), daysInMonth(month));
  return `${month}-${String(day).padStart(2, '0')}`;
}

export function buildOccurrence(rec: Recurring, month: string, now: number): Omit<Transaction, 'id'> {
  return {
    kind: 'expense',
    amountCents: rec.amountCents,
    date: occurrenceDate(month, rec.dayOfMonth),
    month,
    categoryId: rec.categoryId,
    accountId: rec.accountId,
    note: rec.label,
    source: 'recurring',
    recurringId: rec.id,
    createdAt: now,
    updatedAt: now,
  };
}

/** Texte de fréquence affiché à l'écran. */
export function frequencyLabel(everyNMonths: number): string {
  return everyNMonths <= 1 ? 'Tous les mois' : `Tous les ${everyNMonths} mois`;
}
