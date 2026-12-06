import type { AccountId } from '../domain/types';

/** Préférences propres à l'appareil (pas synchronisées). */
const KEY = 'mallet:dernierCompte';

export function getLastAccount(): AccountId {
  const v = localStorage.getItem(KEY);
  return v === 'mastercard' || v === 'wave' ? v : 'desjardins';
}

export function setLastAccount(id: AccountId): void {
  localStorage.setItem(KEY, id);
}
