import { describe, expect, it } from 'vitest';
import { allGoalProgress, goalProgress, goalTotals, savedInMonth, savingMonthsLeft } from './goals';
import type { Goal, GoalEntry } from './types';

const TODAY = '2026-12-26';
const goal = (over: Partial<Goal> = {}): Goal => ({
  id: 'g',
  name: 'Test',
  icon: '🎯',
  targetCents: 200000,
  deadline: '2027-03-01',
  createdAt: 0,
  ...over,
});
let n = 0;
const entry = (amountCents: number, date: string, type: GoalEntry['type'] = 'deposit', goalId = 'g'): GoalEntry => ({
  id: String(++n),
  goalId,
  type,
  amountCents,
  date,
  createdAt: n,
});

describe('savingMonthsLeft', () => {
  it('compte le mois en cours et exclut un mois qui commence à la date limite', () => {
    expect(savingMonthsLeft('2027-03-01', TODAY)).toBe(3); // déc., janv., févr.
    expect(savingMonthsLeft('2027-02-15', TODAY)).toBe(3);
    expect(savingMonthsLeft('2027-01-01', TODAY)).toBe(1);
  });

  it('vaut 0 le jour même ou après', () => {
    expect(savingMonthsLeft(TODAY, TODAY)).toBe(0);
    expect(savingMonthsLeft('2026-12-01', TODAY)).toBe(0);
  });
});

describe('goalProgress', () => {
  it("répartit le montant sur les mois restants, arrondi au cent supérieur", () => {
    const p = goalProgress(goal(), [], TODAY);
    expect(p).toMatchObject({ status: 'active', percent: 0, monthsLeft: 3, monthlyCents: 66667, dueThisMonthCents: 66667 });
  });

  it('garde le même montant mensuel après un versement du mois', () => {
    const p = goalProgress(goal(), [entry(40000, '2026-12-10')], TODAY);
    expect(p).toMatchObject({ savedCents: 40000, percent: 20, monthlyCents: 66667, dueThisMonthCents: 26667 });
  });

  it('recalcule au mois suivant selon ce qui manque', () => {
    const p = goalProgress(goal(), [entry(40000, '2026-12-10')], '2027-01-05');
    expect(p).toMatchObject({ monthsLeft: 2, monthlyCents: 80000, dueThisMonthCents: 80000 });
  });

  it('soustrait les retraits', () => {
    const p = goalProgress(goal(), [entry(50000, '2026-11-10'), entry(20000, '2026-11-20', 'withdrawal')], TODAY);
    expect(p.savedCents).toBe(30000);
  });

  it("n'affiche pas 100 % avant d'avoir tout", () => {
    expect(goalProgress(goal(), [entry(199999, '2026-12-01')], TODAY).percent).toBe(99);
    expect(goalProgress(goal(), [entry(250000, '2026-12-01')], TODAY)).toMatchObject({
      status: 'reached',
      percent: 100,
      remainingCents: 0,
      monthlyCents: 0,
    });
  });

  it('gère sans date et date passée', () => {
    expect(goalProgress(goal({ deadline: undefined }), [], TODAY)).toMatchObject({ status: 'open', monthlyCents: 0 });
    expect(goalProgress(goal({ deadline: '2026-12-01' }), [], TODAY)).toMatchObject({ status: 'overdue', monthlyCents: 0 });
  });
});

describe('savedInMonth', () => {
  it('additionne les versements du mois, tous objectifs confondus, moins les retraits', () => {
    const entries = [
      entry(40000, '2026-12-01'),
      entry(10000, '2026-12-31', 'deposit', 'autre'),
      entry(5000, '2026-12-15', 'withdrawal'),
      entry(99900, '2026-11-30'),
    ];
    expect(savedInMonth(entries, '2026-12')).toBe(45000);
    expect(savedInMonth([entry(5000, '2026-12-15', 'withdrawal')], '2026-12')).toBe(-5000);
    expect(savedInMonth(entries, '2027-01')).toBe(0);
  });
});

describe('allGoalProgress et goalTotals', () => {
  it('trie par urgence et additionne', () => {
    const list = allGoalProgress(
      [
        goal({ id: 'fini', targetCents: 100 }),
        goal({ id: 'coussin', deadline: undefined, targetCents: 100000 }),
        goal({ id: 'poly' }),
        goal({ id: 'france', deadline: '2027-02-15', targetCents: 150000 }),
      ],
      [entry(100, '2026-12-01', 'deposit', 'fini')],
      TODAY,
    );
    expect(list.map((p) => p.goal.id)).toEqual(['france', 'poly', 'coussin', 'fini']);
    expect(goalTotals(list)).toEqual({ savedCents: 100, monthlyCents: 116667, dueThisMonthCents: 116667 });
  });
});
