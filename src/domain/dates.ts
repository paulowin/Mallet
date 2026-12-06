/** Dates locales au format 'YYYY-MM-DD' (jamais de conversion UTC). */

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now);
}

export function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function currentMonth(now: Date = new Date()): string {
  return monthOf(toIsoDate(now));
}

/** Ajoute n mois à 'YYYY-MM' (n peut être négatif). */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const total = y! * 12 + (m! - 1) + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

export function isValidIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toIsoDate(parseIsoDate(iso)) === iso;
}
