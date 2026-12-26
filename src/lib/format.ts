import { addDays, parseIsoDate, todayIso, toIsoDate } from '../domain/dates';

const cad = new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' });
const xof = new Intl.NumberFormat('fr-CA', { maximumFractionDigits: 0 });

/** 123456 → « 1 234,56 $ » (format québécois). */
export function formatCad(cents: number): string {
  return cad.format(cents / 100);
}

/** Avec signe explicite : « +12,00 $ » ou « −12,00 $ ». */
export function formatSignedCad(cents: number, kind: 'income' | 'expense'): string {
  return `${kind === 'income' ? '+' : '−'}${formatCad(Math.abs(cents))}`;
}

/** 12500 → « 12 500 FCFA ». */
export function formatXof(amount: number): string {
  return `${xof.format(amount)} FCFA`;
}

/** « Aujourd'hui », « Hier » ou « lundi 30 novembre ». */
export function formatDayLabel(iso: string, now: Date = new Date()): string {
  if (iso === todayIso(now)) return "Aujourd'hui";
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (iso === toIsoDate(yesterday)) return 'Hier';
  const d = parseIsoDate(iso);
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString('fr-CA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** '2027-03-01' → « 1er mars 2027 ». */
export function formatDate(iso: string): string {
  return parseIsoDate(iso)
    .toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' })
    .replace(/^1 /, '1er ');
}

/** '2026-11-30' → « 30 nov. – 6 déc. 2026 ». */
export function formatWeekLabel(monday: string): string {
  const short = (iso: string, year: boolean) =>
    parseIsoDate(iso)
      .toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) })
      .replace(/^1 /, '1er ');
  const sunday = addDays(monday, 6);
  return `${short(monday, monday.slice(0, 4) !== sunday.slice(0, 4))} – ${short(sunday, true)}`;
}

/** '2026-11' → « novembre 2026 ». */
export function formatMonthLabel(month: string): string {
  return parseIsoDate(`${month}-01`).toLocaleDateString('fr-CA', { month: 'long', year: 'numeric' });
}
