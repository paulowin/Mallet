import { describe, expect, it } from 'vitest';
import { monthDiff } from './dates';
import {
  buildOccurrence,
  isDueMonth,
  monthlyEquivalentCents,
  monthsToGenerate,
  nextDueMonth,
  occurrenceDate,
  occurrenceId,
} from './recurring';
import type { Recurring } from './types';

const opus: Recurring = {
  id: 'opus',
  label: 'OPUS',
  amountCents: 25100,
  everyNMonths: 4,
  startMonth: '2026-11', // période de novembre à février
  dayOfMonth: 1,
  categoryId: 'dep-transport',
  accountId: 'desjardins',
  active: true,
  lastGeneratedMonth: '2026-11',
  createdAt: 0,
};

const loyer: Recurring = { ...opus, id: 'loyer', label: 'Loyer', amountCents: 47900, everyNMonths: 1, categoryId: 'dep-loyer' };

describe('cycle des dépenses fixes', () => {
  it('compte les mois entre deux dates', () => {
    expect(monthDiff('2026-11', '2027-03')).toBe(4);
    expect(monthDiff('2027-03', '2026-11')).toBe(-4);
  });

  it('OPUS tombe en novembre, mars et juillet', () => {
    expect(['2026-11', '2027-03', '2027-07'].every((m) => isDueMonth(opus, m))).toBe(true);
    expect(['2026-12', '2027-01', '2027-02', '2027-04'].some((m) => isDueMonth(opus, m))).toBe(false);
  });

  it('ramène OPUS à 62,75 $ par mois', () => {
    expect(monthlyEquivalentCents(opus)).toBe(6275);
    expect(monthlyEquivalentCents(loyer)).toBe(47900);
  });

  it('donne le prochain passage', () => {
    expect(nextDueMonth(opus)).toBe('2027-03');
    expect(nextDueMonth(loyer)).toBe('2026-12');
  });
});

describe('monthsToGenerate', () => {
  it('ne génère rien pour un mois déjà traité', () => {
    expect(monthsToGenerate(loyer, '2026-11')).toEqual([]);
  });

  it('génère le mois courant pour une dépense mensuelle', () => {
    expect(monthsToGenerate(loyer, '2026-12')).toEqual(['2026-12']);
  });

  it("rattrape les mois manqués si l'app n'a pas été ouverte", () => {
    expect(monthsToGenerate(loyer, '2027-02')).toEqual(['2026-12', '2027-01', '2027-02']);
  });

  it("n'ajoute OPUS qu'au bon mois", () => {
    expect(monthsToGenerate(opus, '2027-02')).toEqual([]);
    expect(monthsToGenerate(opus, '2027-03')).toEqual(['2027-03']);
  });

  it('ne génère rien pour une dépense désactivée', () => {
    expect(monthsToGenerate({ ...loyer, active: false }, '2027-02')).toEqual([]);
  });

  it('limite le rattrapage à 24 mois', () => {
    expect(monthsToGenerate({ ...loyer, lastGeneratedMonth: '2020-01' }, '2026-12')).toHaveLength(24);
  });
});

describe('transaction générée', () => {
  it('ramène le 31 au dernier jour du mois', () => {
    expect(occurrenceDate('2027-02', 31)).toBe('2027-02-28');
    expect(occurrenceDate('2026-12', 5)).toBe('2026-12-05');
  });

  it("a un identifiant fixe par mois, pour éviter les doublons", () => {
    expect(occurrenceId('loyer', '2026-12')).toBe('rec_loyer_2026-12');
  });

  it('reprend les informations de la dépense fixe', () => {
    expect(buildOccurrence(loyer, '2026-12', 42)).toMatchObject({
      kind: 'expense',
      amountCents: 47900,
      date: '2026-12-01',
      month: '2026-12',
      categoryId: 'dep-loyer',
      source: 'recurring',
      recurringId: 'loyer',
    });
  });
});
