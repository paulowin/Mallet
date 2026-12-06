/** Types métier partagés. Montants en cents (entiers), dates 'YYYY-MM-DD', mois 'YYYY-MM'. */

export type TxKind = 'income' | 'expense';
export type TxSource = 'manual' | 'recurring' | 'import';
export type AccountId = 'desjardins' | 'mastercard' | 'wave';
export type Currency = 'CAD' | 'XOF';

export interface Account {
  id: AccountId;
  name: string;
  currency: Currency;
  icon: string;
}

export interface Category {
  id: string;
  name: string;
  kind: TxKind;
  icon: string;
  color: string;
  order: number;
  monthlyBudgetCents?: number;
  archived?: boolean;
}

export interface Transaction {
  id: string;
  kind: TxKind;
  /** Toujours en CAD, toujours positif. */
  amountCents: number;
  /** Compte Wave : montant saisi en FCFA. */
  originalAmountXof?: number;
  /** Taux FCFA par 1 $ CAD utilisé lors de la saisie. */
  rateUsed?: number;
  date: string;
  month: string;
  categoryId: string;
  accountId: AccountId;
  note?: string;
  source: TxSource;
  createdAt: number;
  updatedAt: number;
}

/** Données saisies dans le formulaire, avant ajout des champs techniques. */
export type TransactionInput = Pick<
  Transaction,
  'kind' | 'amountCents' | 'originalAmountXof' | 'rateUsed' | 'date' | 'categoryId' | 'accountId' | 'note'
>;

export interface Settings {
  xofPerCad: number;
  loanCapCents: number;
  seedVersion: number;
  lastBackupAt?: number;
}
