import { describe, expect, it } from 'vitest';
import { biggestIncreases, budgetStatus, compareTotals, expensesByCategory, percentChange, topSlices } from './monthSummary';

const tx = (kind: 'income' | 'expense', categoryId: string, amountCents: number) => ({ kind, categoryId, amountCents });

describe('expensesByCategory', () => {
  it('additionne les sorties par catégorie et ignore les entrées', () => {
    const rows = expensesByCategory([
      tx('expense', 'dep-epicerie', 2500),
      tx('expense', 'dep-loyer', 47900),
      tx('expense', 'dep-epicerie', 1250),
      tx('income', 'rev-cimf', 90000),
    ]);
    expect(rows).toEqual([
      { categoryId: 'dep-loyer', cents: 47900 },
      { categoryId: 'dep-epicerie', cents: 3750 },
    ]);
  });
});

describe('topSlices', () => {
  const rows = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, i) => ({ categoryId: id, cents: (7 - i) * 100 }));

  it('regroupe au-delà de 5 catégories dans « Autres »', () => {
    const slices = topSlices(rows, 5);
    expect(slices).toHaveLength(6);
    expect(slices[5]).toMatchObject({ categoryId: null, cents: 300 }); // f (200) + g (100)
    expect(slices.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
  });

  it('ne crée pas « Autres » pour une seule catégorie de trop', () => {
    expect(topSlices(rows.slice(0, 6), 5).every((s) => s.categoryId !== null)).toBe(true);
  });

  it('retourne une liste vide sans dépenses', () => {
    expect(topSlices([])).toEqual([]);
  });
});

describe('budgetStatus', () => {
  it('est ok sous 80 %', () => {
    expect(budgetStatus(7000, 10000)).toMatchObject({ level: 'ok', remainingCents: 3000 });
  });

  it('prévient à partir de 80 %', () => {
    expect(budgetStatus(8000, 10000).level).toBe('warning');
    expect(budgetStatus(10000, 10000).level).toBe('warning'); // pile au budget : pas encore dépassé
  });

  it('signale un dépassement avec le montant en trop', () => {
    expect(budgetStatus(12500, 10000)).toMatchObject({ level: 'over', remainingCents: -2500, ratio: 1.25 });
  });
});

describe('comparaison avec le mois précédent', () => {
  it('calcule la variation en pourcentage', () => {
    expect(percentChange(120, 100)).toBeCloseTo(20);
    expect(percentChange(80, 100)).toBeCloseTo(-20);
    expect(percentChange(50, 0)).toBeNull();
  });

  it('utilise la valeur absolue pour un solde précédent négatif', () => {
    expect(percentChange(-50, -100)).toBeCloseTo(50); // le solde s'est amélioré
  });

  it('compare les totaux', () => {
    const c = compareTotals(
      { incomeCents: 100000, expenseCents: 60000, balanceCents: 40000 },
      { incomeCents: 100000, expenseCents: 50000, balanceCents: 50000 },
    );
    expect(c.expense).toMatchObject({ deltaCents: 10000, percent: 20 });
    expect(c.balance.deltaCents).toBe(-10000);
  });

  it('trouve les plus grosses hausses', () => {
    const changes = biggestIncreases(
      [
        { categoryId: 'restos', cents: 9000 },
        { categoryId: 'loyer', cents: 47900 },
        { categoryId: 'voyage', cents: 30000 },
      ],
      [
        { categoryId: 'restos', cents: 4000 },
        { categoryId: 'loyer', cents: 47900 },
      ],
    );
    expect(changes.map((c) => c.categoryId)).toEqual(['voyage', 'restos']);
    expect(changes[1]!.deltaCents).toBe(5000);
  });
});
