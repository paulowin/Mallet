import { describe, expect, it } from 'vitest';
import { addDays, weekStart } from './dates';
import { formatDuration, hoursToCsv, isBreakWeek, parseDuration, weekSummary } from './hours';
import type { Job, WorkEntry } from './types';

const jobs: Job[] = [
  { id: 'off', name: 'Emploi A', onCampus: false, createdAt: 0 },
  { id: 'on', name: 'Emploi B', onCampus: true, createdAt: 1 },
];
let n = 0;
const work = (jobId: string, date: string, hours: number, note?: string): WorkEntry => ({
  id: String(++n),
  jobId,
  date,
  minutes: hours * 60,
  note,
  createdAt: n,
});

describe('semaines', () => {
  it('commence le lundi, même le dimanche et au changement d’année', () => {
    expect(weekStart('2026-12-26')).toBe('2026-12-21'); // samedi
    expect(weekStart('2026-12-27')).toBe('2026-12-21'); // dimanche
    expect(weekStart('2026-12-28')).toBe('2026-12-28'); // lundi
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
  });

  it('passe les changements d’heure sans sauter de jour', () => {
    expect(addDays('2027-03-13', 2)).toBe('2027-03-15');
    expect(addDays('2026-11-02', -2)).toBe('2026-10-31');
  });
});

describe('parseDuration', () => {
  it.each([
    ['7', 420],
    ['7,5', 450],
    ['7.25', 435],
    ['7h30', 450],
    ['7 h 30', 450],
    ['7h', 420],
    ['7:05', 425],
    ['45 min', 45],
    ['24', 1440],
  ])('lit « %s »', (raw, minutes) => expect(parseDuration(raw)).toBe(minutes));

  it.each(['', '0', '-3', 'abc', '25', '7h75', '24h01'])('refuse « %s »', (raw) => expect(parseDuration(raw)).toBeNull());
});

describe('formatDuration', () => {
  it('affiche heures et minutes', () => {
    expect([0, 45, 425, 480].map(formatDuration)).toEqual(['0 h', '45 min', '7 h 05', '8 h']);
  });
});

describe('weekSummary', () => {
  const summary = (...entries: WorkEntry[]) => weekSummary('2026-12-02', entries, jobs, []);

  it('ne compte que le hors campus de la semaine dans la limite', () => {
    const s = summary(
      work('off', '2026-11-30', 8), // lundi
      work('off', '2026-12-06', 4), // dimanche
      work('on', '2026-12-01', 15),
      work('off', '2026-11-29', 10), // semaine d'avant
      work('off', '2026-12-07', 10), // semaine d'après
    );
    expect(s).toMatchObject({ offCampusMinutes: 720, onCampusMinutes: 900, status: 'ok', remainingMinutes: 720 });
    expect(s.byJob.map((j) => [j.job.id, j.minutes])).toEqual([
      ['on', 900],
      ['off', 720],
    ]);
  });

  it('prévient à 20 h, permet 24 h pile, alerte au-dessus', () => {
    const status = (h: number) => summary(work('off', '2026-12-01', h)).status;
    expect(status(19.75)).toBe('ok');
    expect(status(20)).toBe('warning');
    expect(status(24)).toBe('warning');
    expect(summary(work('off', '2026-12-01', 24), work('off', '2026-12-02', 0.5))).toMatchObject({
      status: 'over',
      overMinutes: 30,
      remainingMinutes: 0,
    });
  });

  it('compte un emploi inconnu comme hors campus', () => {
    expect(summary(work('?', '2026-12-01', 3)).offCampusMinutes).toBe(180);
  });

  it('suspend la limite seulement si toute la semaine est en congé', () => {
    const breaks = [{ start: '2026-12-22', end: '2027-01-04' }];
    expect(isBreakWeek('2026-12-28', breaks)).toBe(true);
    expect(isBreakWeek('2026-12-21', breaks)).toBe(false);
    expect(weekSummary('2026-12-30', [work('off', '2026-12-29', 24), work('off', '2026-12-30', 8)], jobs, breaks).status).toBe('suspended');
  });
});

describe('hoursToCsv', () => {
  it('exporte dans l’ordre, avec virgule décimale et textes protégés', () => {
    const csv = hoursToCsv([work('on', '2026-12-02', 2), work('off', '2026-12-01', 7.5, '=1+1; "x"')], jobs);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1).split('\r\n')).toEqual([
      'Date;Semaine du;Emploi;Lieu;Heures;Note',
      '2026-12-01;2026-11-30;Emploi A;Hors campus;7,50;"\'=1+1; ""x"""',
      '2026-12-02;2026-11-30;Emploi B;Sur campus;2,00;',
      '',
    ]);
  });
});
