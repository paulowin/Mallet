/** Import d'un relevé : catégories automatiques, lignes à ignorer et doublons. */
import type { StatementLine } from './csv';
import { monthOf, parseIsoDate } from './dates';
import type { AccountId, Category, ImportRule, Transaction, TxKind } from './types';

const UNSORTED: Record<TxKind, string> = { expense: 'dep-autre', income: 'rev-autre' };
/** Une transaction saisie à la main peut dater de quelques jours avant le relevé. */
const SIMILAR_DAYS = 4;

/** Majuscules, sans accents, espaces simples : pour comparer les textes de la banque. */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Vrai si le texte contient le mot-clé en mots entiers (« STM » ne trouve pas « WESTMOUNT »).
 * « * » remplace n'importe quel texte : « PAIEMENT FACTURE*MASTERCARD ».
 */
export function matchesKeyword(text: string, keyword: string): boolean {
  const parts = normalizeText(keyword)
    .split('*')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;
  const pattern = parts.map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp(`(?:^|[^A-Z0-9])${pattern}(?![A-Z])`).test(normalizeText(text));
}

/** Règle qui s'applique : « ignorer » d'abord, sinon le mot-clé le plus long (le plus précis). */
export function findRule(
  line: Pick<StatementLine, 'description' | 'kind'>,
  rules: readonly ImportRule[],
  kindOfCategory: (id: string) => TxKind | undefined,
): ImportRule | undefined {
  let best: ImportRule | undefined;
  let bestLength = 0;
  for (const rule of rules) {
    // Une catégorie de dépense ne s'applique pas à une entrée (remboursement), et inversement.
    if (rule.action === 'categorize' && (!rule.categoryId || kindOfCategory(rule.categoryId) !== line.kind)) continue;
    for (const keyword of rule.keywords) {
      if (!matchesKeyword(line.description, keyword)) continue;
      if (rule.action === 'ignore') return rule;
      if (keyword.length > bestLength) [best, bestLength] = [rule, keyword.length];
    }
  }
  return best;
}

/** Empreinte courte et stable d'un texte (cyrb53), pour des identifiants reproductibles. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * - new : à importer
 * - imported : déjà importée depuis un relevé
 * - similar : ressemble à une transaction saisie à la main ou à une dépense fixe
 * - ignored : une règle dit de l'ignorer (paiement de la carte…)
 */
export type ImportStatus = 'new' | 'imported' | 'similar' | 'ignored';

export interface ImportRow extends StatementLine {
  /** Identifiant de la future transaction : le même relevé redonne le même. */
  id: string;
  categoryId: string;
  /** Faux si aucune règle n'a trouvé la catégorie. */
  sorted: boolean;
  status: ImportStatus;
  similarTo?: Transaction;
}

const daysBetween = (a: string, b: string) =>
  Math.abs(Math.round((parseIsoDate(a).getTime() - parseIsoDate(b).getTime()) / 86_400_000));

export function buildImportRows(
  lines: readonly StatementLine[],
  accountId: AccountId,
  rules: readonly ImportRule[],
  existing: readonly Transaction[],
  categories: readonly Pick<Category, 'id' | 'kind'>[],
): ImportRow[] {
  const existingIds = new Set(existing.map((t) => t.id));
  const kinds = new Map(categories.map((c) => [c.id, c.kind]));
  // Une transaction existante ne peut expliquer qu'une seule ligne du relevé.
  const candidates = existing.filter((t) => t.source !== 'import');
  const used = new Set<string>();
  const seen = new Map<string, number>();

  return lines.map((line) => {
    const key = [accountId, line.date, line.kind, line.amountCents, normalizeText(line.description)].join('|');
    // Deux achats identiques le même jour sont deux vraies transactions : on les numérote.
    const occurrence = (seen.get(key) ?? 0) + 1;
    seen.set(key, occurrence);
    const id = `imp_${hash(`${key}|${occurrence}`)}`;

    const rule = findRule(line, rules, (c) => kinds.get(c));
    const base = {
      ...line,
      id,
      categoryId: (rule?.action === 'categorize' && rule.categoryId) || UNSORTED[line.kind],
      sorted: rule?.action === 'categorize',
    };
    if (existingIds.has(id)) return { ...base, status: 'imported' };
    if (rule?.action === 'ignore') return { ...base, status: 'ignored' };

    const similarTo = candidates
      .filter(
        (t) =>
          !used.has(t.id) &&
          t.kind === line.kind &&
          t.amountCents === line.amountCents &&
          // Dépense fixe : ajoutée le 1er, payée n'importe quand dans le mois, parfois avec un autre compte.
          (t.source === 'recurring'
            ? monthOf(t.date) === monthOf(line.date)
            : t.accountId === accountId && daysBetween(t.date, line.date) <= SIMILAR_DAYS),
      )
      .sort((a, b) => daysBetween(a.date, line.date) - daysBetween(b.date, line.date))[0];
    if (similarTo) {
      used.add(similarTo.id);
      return { ...base, status: 'similar', similarTo };
    }
    return { ...base, status: 'new' };
  });
}
