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
  /** Dépense fixe qui a généré cette transaction. */
  recurringId?: string;
  createdAt: number;
  updatedAt: number;
}

/** Dépense fixe, ajoutée automatiquement tous les N mois. */
export interface Recurring {
  id: string;
  label: string;
  amountCents: number;
  /** 1 = tous les mois, 4 = tous les 4 mois (OPUS)… */
  everyNMonths: number;
  /** Un mois où la dépense tombe : fixe le cycle quand everyNMonths > 1. */
  startMonth: string;
  dayOfMonth: number;
  categoryId: string;
  accountId: AccountId;
  active: boolean;
  /** Dernier mois déjà traité : on ne génère que les mois suivants. */
  lastGeneratedMonth: string;
  createdAt: number;
}

export type RecurringInput = Pick<
  Recurring,
  'label' | 'amountCents' | 'everyNMonths' | 'startMonth' | 'dayOfMonth' | 'categoryId' | 'accountId'
>;

/** Données saisies dans le formulaire, avant ajout des champs techniques. */
export type TransactionInput = Pick<
  Transaction,
  'kind' | 'amountCents' | 'originalAmountXof' | 'rateUsed' | 'date' | 'categoryId' | 'accountId' | 'note'
>;

export interface LoanPerson {
  id: string;
  name: string;
  createdAt: number;
}

/** Un prêt accordé, ou un remboursement reçu. */
export interface LoanEntry {
  id: string;
  personId: string;
  type: 'loan' | 'repayment';
  amountCents: number;
  date: string;
  note?: string;
  createdAt: number;
}

export type LoanEntryInput = Pick<LoanEntry, 'type' | 'amountCents' | 'date' | 'note'>;

/** Objectif d'épargne. */
export interface Goal {
  id: string;
  name: string;
  icon: string;
  targetCents: number;
  /** L'argent doit être prêt avant cette date. Absent : pas de limite. */
  deadline?: string;
  createdAt: number;
}

export type GoalInput = Pick<Goal, 'name' | 'icon' | 'targetCents' | 'deadline'>;

/** Argent ajouté à un objectif, ou retiré. */
export interface GoalEntry {
  id: string;
  goalId: string;
  type: 'deposit' | 'withdrawal';
  amountCents: number;
  date: string;
  createdAt: number;
}

export type GoalEntryInput = Pick<GoalEntry, 'type' | 'amountCents' | 'date'>;

export interface Job {
  id: string;
  name: string;
  /** Sur le campus : ne compte pas dans la limite de 24 h. */
  onCampus: boolean;
  createdAt: number;
}

export type JobInput = Pick<Job, 'name' | 'onCampus'>;

/** Heures travaillées un jour donné. */
export interface WorkEntry {
  id: string;
  jobId: string;
  date: string;
  minutes: number;
  note?: string;
  createdAt: number;
}

export type WorkEntryInput = Pick<WorkEntry, 'jobId' | 'date' | 'minutes' | 'note'>;

/** Congé scolaire, premier et dernier jour inclus. */
export interface BreakPeriod {
  start: string;
  end: string;
}

export interface Settings {
  xofPerCad: number;
  loanCapCents: number;
  seedVersion: number;
  lastBackupAt?: number;
  breakPeriods?: BreakPeriod[];
}
