import { addDays, weekStart } from './dates';
import type { BreakPeriod, Job, WorkEntry } from './types';

/** Permis d'études : maximum d'heures hors campus par semaine pendant les sessions. */
export const WEEKLY_LIMIT_MINUTES = 24 * 60;
/** On prévient à partir de 20 h. */
export const WEEKLY_WARNING_MINUTES = 20 * 60;
const DAY_MINUTES = 24 * 60;

/**
 * Lit une durée : « 7 », « 7,5 », « 7h30 », « 7 h 30 », « 7:30 », « 45 min ».
 * Retourne des minutes, ou null si la saisie est invalide, nulle ou dépasse 24 h.
 */
export function parseDuration(input: string): number | null {
  const s = input.replace(/\s/g, '').toLowerCase().replace(',', '.');
  let minutes: number;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{1,2})(?:h|:)(\d{1,2})?(?:min|m)?$/))) {
    const rest = Number(m[2] ?? 0);
    if (rest > 59) return null;
    minutes = Number(m[1]) * 60 + rest;
  } else if ((m = s.match(/^(\d{1,4})(?:min|m)$/))) {
    minutes = Number(m[1]);
  } else if ((m = s.match(/^(\d{1,2}(?:\.\d{1,2})?)$/))) {
    minutes = Math.round(Number(m[1]) * 60);
  } else {
    return null;
  }
  return minutes > 0 && minutes <= DAY_MINUTES ? minutes : null;
}

/** 450 → « 7 h 30 », 480 → « 8 h », 45 → « 45 min ». */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0 && m > 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}

/**
 * Vrai si les 7 jours de la semaine tombent dans des congés scolaires.
 * Une semaine à cheval sur la session garde la limite : c'est le choix prudent.
 */
export function isBreakWeek(monday: string, breaks: readonly BreakPeriod[]): boolean {
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i);
    if (!breaks.some((b) => b.start <= day && day <= b.end)) return false;
  }
  return true;
}

/**
 * - ok : sous 20 h
 * - warning : de 20 h à 24 h (24 h pile est permis)
 * - over : plus de 24 h
 * - suspended : semaine de congé, pas de limite
 */
export type WeekStatus = 'ok' | 'warning' | 'over' | 'suspended';

export interface WeekSummary {
  monday: string;
  sunday: string;
  /** Heures de la semaine, de la plus récente à la plus ancienne. */
  entries: WorkEntry[];
  offCampusMinutes: number;
  onCampusMinutes: number;
  /** Total par emploi, du plus grand au plus petit. */
  byJob: { job: Job; minutes: number }[];
  status: WeekStatus;
  /** Ce qu'il reste avant 24 h (0 si dépassé). */
  remainingMinutes: number;
  overMinutes: number;
}

export function weekSummary(
  date: string,
  entries: readonly WorkEntry[],
  jobs: readonly Job[],
  breaks: readonly BreakPeriod[],
): WeekSummary {
  const monday = weekStart(date);
  const sunday = addDays(monday, 6);
  const week = entries
    .filter((e) => monday <= e.date && e.date <= sunday)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  const jobById = new Map(jobs.map((j) => [j.id, j]));
  const minutesByJob = new Map<string, number>();
  let offCampusMinutes = 0;
  let onCampusMinutes = 0;
  for (const e of week) {
    const job = jobById.get(e.jobId);
    // Emploi inconnu : compté hors campus, pour ne jamais sous-estimer.
    if (job?.onCampus) onCampusMinutes += e.minutes;
    else offCampusMinutes += e.minutes;
    minutesByJob.set(e.jobId, (minutesByJob.get(e.jobId) ?? 0) + e.minutes);
  }

  let status: WeekStatus;
  if (isBreakWeek(monday, breaks)) status = 'suspended';
  else if (offCampusMinutes > WEEKLY_LIMIT_MINUTES) status = 'over';
  else if (offCampusMinutes >= WEEKLY_WARNING_MINUTES) status = 'warning';
  else status = 'ok';

  return {
    monday,
    sunday,
    entries: week,
    offCampusMinutes,
    onCampusMinutes,
    byJob: jobs
      .map((job) => ({ job, minutes: minutesByJob.get(job.id) ?? 0 }))
      .filter((j) => j.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes),
    status,
    remainingMinutes: Math.max(0, WEEKLY_LIMIT_MINUTES - offCampusMinutes),
    overMinutes: Math.max(0, offCampusMinutes - WEEKLY_LIMIT_MINUTES),
  };
}

function csvCell(value: string): string {
  // Un texte qui commence par = + - @ serait lu comme une formule par Excel.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Historique complet, du plus ancien au plus récent, au format d'Excel en français (« ; » et virgule). */
export function hoursToCsv(entries: readonly WorkEntry[], jobs: readonly Job[]): string {
  const jobById = new Map(jobs.map((j) => [j.id, j]));
  const rows = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((e) => {
      const job = jobById.get(e.jobId);
      return [
        e.date,
        weekStart(e.date),
        csvCell(job?.name ?? 'Emploi supprimé'),
        job?.onCampus ? 'Sur campus' : 'Hors campus',
        (e.minutes / 60).toFixed(2).replace('.', ','),
        csvCell(e.note ?? ''),
      ].join(';');
    });
  // Le BOM en tête permet à Excel de lire les accents.
  return '\uFEFF' + ['Date;Semaine du;Emploi;Lieu;Heures;Note', ...rows].join('\r\n') + '\r\n';
}
