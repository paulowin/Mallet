import type { Account, AccountId, Category, GoalInput, ImportRuleInput, RecurringInput, Settings, TxKind } from './types';

/** Palette de marque (guide de style Financy). */
export const BRAND = {
  red: '#E0533D',
  lavender: '#9DA7D0',
  teal: '#469B88',
  blue: '#377CC8',
  yellow: '#EED868',
  pink: '#E78C9D',
} as const;

/**
 * Couleurs des graphiques : teintes Financy assombries pour rester distinctes,
 * y compris pour les daltoniens (validé en mode clair et sombre). Ordre fixe.
 */
export const CHART_COLORS = ['#D2452F', '#2F6DB5', '#B8891A', '#1F8A6E', '#7A6FC4'] as const;

const PALETTE = [BRAND.red, BRAND.blue, BRAND.teal, BRAND.yellow, BRAND.pink, BRAND.lavender];

export const ACCOUNTS: readonly Account[] = [
  { id: 'desjardins', name: 'Desjardins (chèque)', currency: 'CAD', icon: '🏦' },
  { id: 'mastercard', name: 'Mastercard', currency: 'CAD', icon: '💳' },
  { id: 'wave', name: 'Wave (FCFA)', currency: 'XOF', icon: '🌊' },
];

export function getAccount(id: AccountId): Account {
  return ACCOUNTS.find((a) => a.id === id) ?? ACCOUNTS[0]!;
}

type CategorySeed = [id: string, name: string, icon: string];

const INCOME: CategorySeed[] = [
  ['rev-cimf', 'CIMF', '💼'],
  ['rev-parascolaires', 'Parascolaires', '🎯'],
  ['rev-surveillances', 'Surveillances Poly', '📝'],
  ['rev-charge-tp', 'Chargé de TP', '🧑‍🏫'],
  ['rev-freelance', 'Freelance', '💻'],
  ['rev-allocation', 'Allocation Canada', '🍁'],
  ['rev-autre', 'Autre', '➕'],
];

const EXPENSE: CategorySeed[] = [
  ['dep-loyer', 'Loyer', '🏠'],
  ['dep-transport', 'Transport', '🚇'],
  ['dep-telephone', 'Téléphone', '📱'],
  ['dep-abonnements', 'Abonnements', '🔁'],
  ['dep-epicerie', 'Épicerie', '🛒'],
  ['dep-restos', 'Restos', '🍽️'],
  ['dep-uber', 'Uber/covoiturage', '🚗'],
  ['dep-shopping', 'Shopping', '🛍️'],
  ['dep-sorties', 'Sorties', '🎉'],
  ['dep-scolarite', 'Frais de scolarité', '🎓'],
  ['dep-conduite', 'École de conduite', '🚦'],
  ['dep-voyage', 'Voyage', '✈️'],
  ['dep-autre', 'Autre', '📦'],
];

function build(kind: TxKind, seeds: CategorySeed[]): Category[] {
  return seeds.map(([id, name, icon], i) => ({
    id,
    name,
    kind,
    icon,
    color: PALETTE[i % PALETTE.length]!,
    order: i,
  }));
}

export const DEFAULT_CATEGORIES: readonly Category[] = [...build('income', INCOME), ...build('expense', EXPENSE)];

/** Dépenses fixes préremplies (modifiables et désactivables dans l'app). */
export const DEFAULT_RECURRING: readonly (RecurringInput & { id: string })[] = [
  {
    id: 'loyer-udem',
    label: 'Loyer résidence UdeM',
    amountCents: 47900,
    everyNMonths: 1,
    startMonth: '2026-11',
    dayOfMonth: 1,
    categoryId: 'dep-loyer',
    accountId: 'desjardins',
  },
  {
    id: 'opus',
    label: 'OPUS',
    amountCents: 25100,
    everyNMonths: 4,
    startMonth: '2026-11', // période en cours : novembre à février, puis mars
    dayOfMonth: 1,
    categoryId: 'dep-transport',
    accountId: 'desjardins',
  },
  {
    id: 'fizz',
    label: 'Téléphone Fizz',
    amountCents: 3283,
    everyNMonths: 1,
    startMonth: '2026-11',
    dayOfMonth: 1,
    categoryId: 'dep-telephone',
    accountId: 'desjardins',
  },
  {
    id: 'claude',
    label: 'Claude (ma part)',
    amountCents: 1400,
    everyNMonths: 1,
    startMonth: '2026-11',
    dayOfMonth: 1,
    categoryId: 'dep-abonnements',
    accountId: 'desjardins',
  },
];

/** Objectifs d'épargne préremplis (modifiables et supprimables dans l'app). */
export const DEFAULT_GOALS: readonly (GoalInput & { id: string })[] = [
  { id: 'frais-poly-h2027', name: 'Frais Poly hiver 2027', icon: '🎓', targetCents: 200000, deadline: '2027-03-01' },
  { id: 'voyage-france', name: 'Voyage France', icon: '✈️', targetCents: 150000, deadline: '2027-02-15' },
  { id: 'coussin-urgence', name: "Coussin d'urgence", icon: '🛟', targetCents: 100000 },
];

/** Règles d'import préremplies (modifiables et supprimables dans l'app). */
/** Desjardins coupe les longs textes : « … Desjardins Cash Back Mastercar ». */
export const CUT_CARD_PAYMENT_KEYWORD = 'PAIEMENT FACTURE*MASTERCAR';

export const DEFAULT_IMPORT_RULES: readonly (ImportRuleInput & { id: string })[] = [
  { id: 'paiement-carte', keywords: ['PAIEMENT CAISSE', 'PAIEMENT FACTURE*MASTERCARD', CUT_CARD_PAYMENT_KEYWORD], action: 'ignore' },
  { id: 'loyer', keywords: ['U DE M RESIDENCE', 'UDEM WEB RESIDENCES'], action: 'categorize', categoryId: 'dep-loyer' },
  { id: 'epicerie', keywords: ['DOLLARAMA', 'MAXI'], action: 'categorize', categoryId: 'dep-epicerie' },
  { id: 'telephone', keywords: ['FIZZ'], action: 'categorize', categoryId: 'dep-telephone' },
  { id: 'transport', keywords: ['OPUS', 'STM'], action: 'categorize', categoryId: 'dep-transport' },
  { id: 'uber', keywords: ['UBER', 'LYFT'], action: 'categorize', categoryId: 'dep-uber' },
  { id: 'abonnements', keywords: ['ANTHROPIC', 'OPENAI'], action: 'categorize', categoryId: 'dep-abonnements' },
  { id: 'scolarite', keywords: ['POLYTECHNIQUE'], action: 'categorize', categoryId: 'dep-scolarite' },
];

/** Incrémenter à chaque étape qui ajoute des données par défaut. */
export const SEED_VERSION = 5;

export const DEFAULT_SETTINGS: Settings = {
  xofPerCad: 440,
  loanCapCents: 30000,
  seedVersion: SEED_VERSION,
};
