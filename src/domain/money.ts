/** Calculs d'argent. Tout est en cents entiers pour éviter les erreurs d'arrondi. */

/**
 * Convertit une saisie utilisateur (« 1 234,56 », « 12.5 », « 479 $ ») en cents.
 * Retourne null si la saisie est invalide, nulle ou négative.
 */
export function parseAmountToCents(input: string): number | null {
  const cleaned = input
    .replace(/[\s  $]/g, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return cents > 0 ? cents : null;
}

/** Saisie d'un montant en FCFA (entier, sans décimales). */
export function parseXof(input: string): number | null {
  const cleaned = input.replace(/[\s  ]/g, '').replace(/fcfa$/i, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return value > 0 ? value : null;
}

/** Conversion approximative FCFA → cents CAD selon le taux « FCFA pour 1 $ ». */
export function xofToCents(xof: number, xofPerCad: number): number {
  if (xofPerCad <= 0) throw new Error('Le taux FCFA/CAD doit être positif');
  return Math.round((xof * 100) / xofPerCad);
}

export interface ParsedAmount {
  amountCents: number;
  originalAmountXof?: number;
  rateUsed?: number;
}

/**
 * Lit le montant saisi selon la devise du compte. Pour Wave (XOF), la saisie est
 * en FCFA : on garde le montant d'origine et le taux, et on stocke l'équivalent CAD.
 */
export function amountFromInput(raw: string, currency: 'CAD' | 'XOF', xofPerCad: number): ParsedAmount | null {
  if (currency === 'CAD') {
    const amountCents = parseAmountToCents(raw);
    return amountCents === null ? null : { amountCents };
  }
  const xof = parseXof(raw);
  if (xof === null) return null;
  const amountCents = xofToCents(xof, xofPerCad);
  return amountCents > 0 ? { amountCents, originalAmountXof: xof, rateUsed: xofPerCad } : null;
}

/** Cents → texte éditable dans un champ (« 1234,56 »). */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');
}
