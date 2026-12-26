import type { LoanEntry, LoanPerson } from './types';

export interface PersonBalance {
  person: LoanPerson;
  /** Du plus récent au plus ancien. */
  entries: LoanEntry[];
  lentCents: number;
  repaidCents: number;
  /** Positif : la personne me doit de l'argent. Négatif : elle a trop remboursé. */
  dueCents: number;
}

/** Solde de chaque personne, de la plus grosse dette à la plus petite. */
export function personBalances(people: readonly LoanPerson[], entries: readonly LoanEntry[]): PersonBalance[] {
  return people
    .map((person) => {
      const own = entries
        .filter((e) => e.personId === person.id)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
      let lentCents = 0;
      let repaidCents = 0;
      for (const e of own) {
        if (e.type === 'loan') lentCents += e.amountCents;
        else repaidCents += e.amountCents;
      }
      return { person, entries: own, lentCents, repaidCents, dueCents: lentCents - repaidCents };
    })
    .sort((a, b) => b.dueCents - a.dueCents || a.person.name.localeCompare(b.person.name, 'fr'));
}

/** Total qu'on me doit. Un trop-perçu d'une personne ne réduit pas la dette des autres. */
export function totalOwedCents(balances: readonly Pick<PersonBalance, 'dueCents'>[]): number {
  return balances.reduce((sum, b) => sum + Math.max(0, b.dueCents), 0);
}

export interface CapStatus {
  exceeded: boolean;
  /** Montant au-dessus du plafond (0 si respecté). */
  overCents: number;
  /** Ce que je peux encore prêter (0 si dépassé). */
  remainingCents: number;
  ratio: number;
}

/** Compare le total prêté non remboursé au plafond. Pile au plafond n'est pas un dépassement. */
export function capStatus(owedCents: number, capCents: number): CapStatus {
  return {
    exceeded: owedCents > capCents,
    overCents: Math.max(0, owedCents - capCents),
    remainingCents: Math.max(0, capCents - owedCents),
    ratio: capCents > 0 ? owedCents / capCents : owedCents > 0 ? 1 : 0,
  };
}

/** Retrouve une personne par son nom, sans tenir compte des majuscules, accents et espaces. */
export function findPersonByName(people: readonly LoanPerson[], name: string): LoanPerson | undefined {
  const normalize = (s: string) =>
    s
      .trim()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const wanted = normalize(name);
  return people.find((p) => normalize(p.name) === wanted);
}
