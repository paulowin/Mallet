import { describe, expect, it } from 'vitest';
import type { StatementLine } from './csv';
import { DEFAULT_CATEGORIES, DEFAULT_IMPORT_RULES } from './defaults';
import { buildImportRows, matchesKeyword } from './importer';
import type { Transaction } from './types';

const RULES = DEFAULT_IMPORT_RULES.map((r, i) => ({ ...r, createdAt: i }));
const line = (description: string, dollars: number, date = '2026-12-10', kind: StatementLine['kind'] = 'expense'): StatementLine => ({
  date,
  description,
  kind,
  amountCents: Math.round(dollars * 100),
});
const tx = (over: Partial<Transaction>): Transaction => ({
  id: 't',
  kind: 'expense',
  amountCents: 1000,
  date: '2026-12-10',
  month: '2026-12',
  categoryId: 'dep-restos',
  accountId: 'desjardins',
  source: 'manual',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});
const build = (lines: StatementLine[], existing: Transaction[] = [], account: 'desjardins' | 'mastercard' = 'desjardins') =>
  buildImportRows(lines, account, RULES, existing, DEFAULT_CATEGORIES);

describe('matchesKeyword', () => {
  it('ignore accents et majuscules, mais cherche des mots entiers', () => {
    expect(matchesKeyword('Achat / Dollarama #123', 'DOLLARAMA')).toBe(true);
    expect(matchesKeyword('ÉPICERIE  DU COIN', 'epicerie du')).toBe(true);
    expect(matchesKeyword('CAFE WESTMOUNT', 'STM')).toBe(false);
    expect(matchesKeyword('UBER* TRIP', 'UBER')).toBe(true);
    expect(matchesKeyword('MAXI1234', 'MAXI')).toBe(true);
    expect(matchesKeyword('TEST', ' * ')).toBe(false);
  });

  it('accepte * et les caractères spéciaux', () => {
    expect(matchesKeyword('Paiement facture - AccèsD / Mastercard Desjardins', 'PAIEMENT FACTURE*MASTERCARD')).toBe(true);
    expect(matchesKeyword('Paiement facture / Hydro', 'PAIEMENT FACTURE*MASTERCARD')).toBe(false);
    expect(matchesKeyword('A.B (C)', 'A.B (C)')).toBe(true);
  });
});

describe('règles préremplies', () => {
  it.each([
    ['U DE M RESIDENCE MONTREAL', 'dep-loyer'],
    ['UDEM WEB RESIDENCES', 'dep-loyer'],
    ['DOLLARAMA #0123', 'dep-epicerie'],
    ['MAXI MONTREAL', 'dep-epicerie'],
    ['FIZZ', 'dep-telephone'],
    ['OPUS RECHARGE', 'dep-transport'],
    ['STM METRO', 'dep-transport'],
    ['UBER *TRIP', 'dep-uber'],
    ['LYFT RIDE', 'dep-uber'],
    ['ANTHROPIC', 'dep-abonnements'],
    ['OPENAI *CHATGPT', 'dep-abonnements'],
    ['ECOLE POLYTECHNIQUE', 'dep-scolarite'],
  ])('« %s » → %s', (description, categoryId) => {
    expect(build([line(description, 10)])[0]).toMatchObject({ categoryId, sorted: true, status: 'new' });
  });

  it('ignore les paiements de la carte, des deux côtés', () => {
    expect(build([line('Paiement facture / Mastercard', 300)])[0]!.status).toBe('ignored');
    expect(build([line('PAIEMENT CAISSE', 300, '2026-12-10', 'income')], [], 'mastercard')[0]!.status).toBe('ignored');
    // Texte coupé par Desjardins.
    expect(build([line('Paiement facture - AccesD Internet /Desjardins Cash Back Mastercar', 300)])[0]!.status).toBe('ignored');
  });

  it('laisse le reste à classer, et ne met pas un remboursement dans une dépense', () => {
    expect(build([line('INCONNU', 10)])[0]).toMatchObject({ categoryId: 'dep-autre', sorted: false });
    expect(build([line('MAXI', 10, '2026-12-10', 'income')])[0]).toMatchObject({ categoryId: 'rev-autre', sorted: false });
  });

  it('préfère le mot-clé le plus précis', () => {
    const rules = [...RULES, { id: 'x', keywords: ['UBER EATS'], action: 'categorize' as const, categoryId: 'dep-restos', createdAt: 99 }];
    const row = buildImportRows([line('UBER EATS MTL', 20)], 'mastercard', rules, [], DEFAULT_CATEGORIES)[0]!;
    expect(row.categoryId).toBe('dep-restos');
  });
});

describe('doublons', () => {
  it('reconnaît un relevé déjà importé, même si les lignes ont changé d’ordre', () => {
    const lines = [line('CAFE', 3), line('CAFE', 3), line('MAXI', 40)];
    const first = build(lines);
    expect(new Set(first.map((r) => r.id)).size).toBe(3); // deux cafés identiques = deux transactions
    const existing = first.map((r) => tx({ id: r.id, source: 'import', amountCents: r.amountCents }));
    expect(build([...lines].reverse(), existing).every((r) => r.status === 'imported')).toBe(true);
    expect(build([...lines, line('CAFE', 3)], existing).at(-1)!.status).toBe('new');
  });

  it('repère une dépense fixe du même mois, même avec un autre compte', () => {
    const rent = tx({ id: 'rec', source: 'recurring', amountCents: 47900, date: '2026-12-01' });
    expect(build([line('U DE M RESIDENCE', 479, '2026-12-20')], [rent], 'mastercard')[0]).toMatchObject({ status: 'similar', similarTo: { id: 'rec' } });
    expect(build([line('U DE M RESIDENCE', 479, '2027-01-02')], [rent])[0]!.status).toBe('new');
  });

  it('repère une saisie à la main proche, une seule fois', () => {
    const manual = tx({ date: '2026-12-08' });
    expect(build([line('RESTO', 10), line('RESTO', 10, '2026-12-11')], [manual]).map((r) => r.status)).toEqual(['similar', 'new']);
    expect(build([line('RESTO', 10, '2026-12-20')], [manual])[0]!.status).toBe('new');
    expect(build([line('RESTO', 10)], [manual], 'mastercard')[0]!.status).toBe('new');
  });
});
