import { describe, expect, it } from 'vitest';
import { capStatus, findPersonByName, personBalances, totalOwedCents } from './loans';
import type { LoanEntry, LoanPerson } from './types';

const people: LoanPerson[] = [
  { id: 'a', name: 'Personne A', createdAt: 1 },
  { id: 'b', name: 'Personne B', createdAt: 2 },
];

const entry = (id: string, personId: string, type: LoanEntry['type'], amountCents: number, date: string): LoanEntry => ({
  id,
  personId,
  type,
  amountCents,
  date,
  createdAt: 0,
});

describe('personBalances', () => {
  it('calcule prêté, remboursé et solde dû par personne', () => {
    const [first, second] = personBalances(people, [
      entry('1', 'a', 'loan', 5000, '2026-12-01'),
      entry('2', 'b', 'loan', 10000, '2026-12-02'),
      entry('3', 'b', 'repayment', 2500, '2026-12-10'),
    ]);
    expect(first).toMatchObject({ lentCents: 10000, repaidCents: 2500, dueCents: 7500 });
    expect(first!.person.id).toBe('b');
    expect(first!.entries.map((e) => e.id)).toEqual(['3', '2']);
    expect(second).toMatchObject({ dueCents: 5000 });
  });

  it('garde une personne sans mouvement, à zéro', () => {
    expect(personBalances(people, [])).toHaveLength(2);
  });
});

describe('totalOwedCents', () => {
  it('additionne les dettes sans déduire un trop-perçu', () => {
    const balances = personBalances(people, [
      entry('1', 'a', 'loan', 5000, '2026-12-01'),
      entry('2', 'b', 'loan', 1000, '2026-12-01'),
      entry('3', 'b', 'repayment', 3000, '2026-12-02'),
    ]);
    expect(balances.find((b) => b.person.id === 'b')!.dueCents).toBe(-2000);
    expect(totalOwedCents(balances)).toBe(5000);
  });
});

describe('capStatus', () => {
  it('respecte le plafond, y compris pile dessus', () => {
    expect(capStatus(12500, 30000)).toMatchObject({ exceeded: false, remainingCents: 17500 });
    expect(capStatus(30000, 30000)).toMatchObject({ exceeded: false, remainingCents: 0 });
  });

  it('signale un dépassement', () => {
    expect(capStatus(35000, 30000)).toMatchObject({ exceeded: true, overCents: 5000, remainingCents: 0 });
  });
});

describe('findPersonByName', () => {
  it('ignore majuscules, accents et espaces', () => {
    const list = [{ id: 'z', name: 'Zoé', createdAt: 0 }];
    expect(findPersonByName(list, '  zoe ')?.id).toBe('z');
    expect(findPersonByName(list, 'Zo')).toBeUndefined();
  });
});
