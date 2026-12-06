import { describe, expect, it } from 'vitest';
import { addMonths, isValidIsoDate, monthOf } from './dates';
import { computeTotals, groupByDay } from './transactions';

describe('computeTotals', () => {
  it('calcule entrées, sorties et solde', () => {
    const totals = computeTotals([
      { kind: 'income', amountCents: 120000 },
      { kind: 'expense', amountCents: 47900 },
      { kind: 'expense', amountCents: 3283 },
    ]);
    expect(totals).toEqual({ incomeCents: 120000, expenseCents: 51183, balanceCents: 68817 });
  });

  it('donne un solde négatif quand on dépense plus', () => {
    expect(computeTotals([{ kind: 'expense', amountCents: 1000 }]).balanceCents).toBe(-1000);
  });

  it('retourne zéro pour une liste vide', () => {
    expect(computeTotals([])).toEqual({ incomeCents: 0, expenseCents: 0, balanceCents: 0 });
  });
});

describe('groupByDay', () => {
  it('regroupe par jour, du plus récent au plus ancien', () => {
    const groups = groupByDay([
      { id: 'a', date: '2026-11-01', createdAt: 1 },
      { id: 'b', date: '2026-11-30', createdAt: 2 },
      { id: 'c', date: '2026-11-30', createdAt: 3 },
    ]);
    expect(groups.map((g) => g.date)).toEqual(['2026-11-30', '2026-11-01']);
    expect(groups[0]!.items.map((t) => t.id)).toEqual(['c', 'b']);
  });
});

describe('dates', () => {
  it('ajoute des mois en changeant d’année', () => {
    expect(addMonths('2026-11', 4)).toBe('2027-03');
    expect(addMonths('2027-01', -1)).toBe('2026-12');
  });

  it('extrait le mois et valide les dates', () => {
    expect(monthOf('2027-02-15')).toBe('2027-02');
    expect(isValidIsoDate('2027-02-29')).toBe(false);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
  });
});
