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

/** Nombre de mois de `from` à `to` ('2026-11' → '2027-03' = 4). */
export function monthDiff(from: string, to: string): number {
  const [fy, fm] = from.split('-').map(Number);
  const [ty, tm] = to.split('-').map(Number);
  return (ty! - fy!) * 12 + (tm! - fm!);
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y!, m!, 0).getDate();
}

/** Ajoute n jours (n peut être négatif). */
export function addDays(iso: string, n: number): string {
  const d = parseIsoDate(iso);
  return toIsoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

/** Lundi de la semaine qui contient cette date (semaine du lundi au dimanche). */
export function weekStart(iso: string): string {
  const day = parseIsoDate(iso).getDay(); // 0 = dimanche
  return addDays(iso, -((day + 6) % 7));
}

export function isValidIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toIsoDate(parseIsoDate(iso)) === iso;
}
