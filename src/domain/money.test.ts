import { describe, expect, it } from 'vitest';
import { amountFromInput, centsToInput, parseAmountToCents, parseXof, xofToCents } from './money';

describe('parseAmountToCents', () => {
  it.each([
    ['479', 47900],
    ['32,83', 3283],
    ['62.75', 6275],
    ['1 234,56', 123456],
    ['1 234,5', 123450],
    ['14 $', 1400],
  ])('lit « %s » comme %i cents', (input, expected) => {
    expect(parseAmountToCents(input)).toBe(expected);
  });

  it.each(['', '0', '0,00', 'abc', '-5', '1,234', '12,345'])('refuse « %s »', (input) => {
    expect(parseAmountToCents(input)).toBeNull();
  });
});

describe('FCFA', () => {
  it('lit un montant entier en FCFA', () => {
    expect(parseXof('25 000')).toBe(25000);
    expect(parseXof('25000 FCFA')).toBe(25000);
    expect(parseXof('25,5')).toBeNull();
  });

  it('convertit en cents CAD selon le taux', () => {
    expect(xofToCents(44000, 440)).toBe(10000);
    expect(xofToCents(1000, 440)).toBe(227); // 2,2727… $ arrondi au cent
  });

  it('refuse un taux nul', () => {
    expect(() => xofToCents(1000, 0)).toThrow();
  });
});

describe('amountFromInput', () => {
  it('garde le montant FCFA et le taux pour Wave', () => {
    expect(amountFromInput('44 000', 'XOF', 440)).toEqual({ amountCents: 10000, originalAmountXof: 44000, rateUsed: 440 });
  });

  it('ne garde que les cents pour un compte en CAD', () => {
    expect(amountFromInput('12,50', 'CAD', 440)).toEqual({ amountCents: 1250 });
  });
});

describe('centsToInput', () => {
  it('produit un texte réutilisable dans le champ', () => {
    expect(centsToInput(47900)).toBe('479');
    expect(centsToInput(3283)).toBe('32,83');
    expect(parseAmountToCents(centsToInput(3283))).toBe(3283);
  });
});
