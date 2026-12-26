import { ChevronLeft, ChevronRight, CircleAlert, Download, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BreaksEditor } from '../components/hours/BreaksEditor';
import { JobForm } from '../components/hours/JobForm';
import { WorkEntryForm } from '../components/hours/WorkEntryForm';
import { Fab } from '../components/ui/Fab';
import { Sheet } from '../components/ui/Sheet';
import { addDays, todayIso, weekStart } from '../domain/dates';
import { formatDuration, hoursToCsv, WEEKLY_LIMIT_MINUTES, type WeekSummary } from '../domain/hours';
import type { Job, WorkEntry } from '../domain/types';
import { useHours } from '../hooks/useHours';
import { formatDayLabel, formatWeekLabel } from '../lib/format';
import { saveFile } from '../lib/saveFile';

type Mode = { type: 'closed' } | { type: 'entry'; entry?: WorkEntry } | { type: 'job'; job?: Job } | { type: 'breaks' };

export function Hours() {
  const today = todayIso();
  const [monday, setMonday] = useState(() => weekStart(today));
  const { jobs, entries, breaks, week, loading, error } = useHours(monday);
  const [mode, setMode] = useState<Mode>({ type: 'closed' });
  const close = () => setMode({ type: 'closed' });
  const jobById = new Map(jobs.map((j) => [j.id, j]));
  const isCurrentWeek = monday === weekStart(today);

  return (
    <>
      <header className="mb-4 flex items-center gap-2">
        <Link to="/plus" aria-label="Retour" className="-ml-2 p-2">
          <ChevronLeft size={22} />
        </Link>
        <h1 className="flex-1 text-2xl font-bold">Heures de travail</h1>
      </header>

      <div className="flex items-center justify-between rounded-2xl bg-card p-1">
        <button type="button" aria-label="Semaine précédente" onClick={() => setMonday(addDays(monday, -7))} className="p-2">
          <ChevronLeft size={20} />
        </button>
        <span className="text-center font-bold">{isCurrentWeek ? 'Cette semaine' : formatWeekLabel(monday)}</span>
        <button type="button" aria-label="Semaine suivante" onClick={() => setMonday(addDays(monday, 7))} className="p-2">
          <ChevronRight size={20} />
        </button>
      </div>

      <WeekCard week={week} />

      {error ? (
        <p role="alert" className="mt-6 text-expense">
          Erreur de chargement : {error}
        </p>
      ) : loading ? (
        <p className="mt-6 text-muted">Chargement…</p>
      ) : (
        <>
          <section className="mt-6">
            <h2 className="mb-3 text-xl font-bold">Heures de la semaine</h2>
            {week.entries.length === 0 ? (
              <p className="rounded-3xl bg-card p-6 text-center text-muted">
                {jobs.length === 0 ? "Ajoute d'abord un emploi, plus bas." : 'Aucune heure. Touche + pour en ajouter.'}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {week.entries.map((e) => {
                  const job = jobById.get(e.jobId);
                  return (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => setMode({ type: 'entry', entry: e })}
                        className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{job?.name ?? 'Emploi supprimé'}</span>
                          <span className="block truncate text-sm text-muted">
                            <span className="inline-block first-letter:uppercase">{formatDayLabel(e.date)}</span>
                            {e.note && ` · ${e.note}`}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="tabular block font-bold">{formatDuration(e.minutes)}</span>
                          <span className="block text-xs text-muted">{job?.onCampus ? 'Sur campus' : 'Hors campus'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-bold">Emplois</h2>
              <button type="button" onClick={() => setMode({ type: 'job' })} className="flex items-center gap-1 text-sm font-semibold text-brand-blue">
                <Plus size={16} /> Ajouter
              </button>
            </div>
            {jobs.length === 0 ? (
              <button type="button" onClick={() => setMode({ type: 'job' })} className="w-full rounded-3xl bg-card p-6 text-center font-semibold text-brand-blue">
                Ajouter mon premier emploi
              </button>
            ) : (
              <ul className="flex flex-col gap-2">
                {jobs.map((j) => (
                  <li key={j.id}>
                    <button
                      type="button"
                      onClick={() => setMode({ type: 'job', job: j })}
                      aria-label={`Modifier l'emploi ${j.name}`}
                      className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{j.name}</span>
                        <span className="block text-sm text-muted">{j.onCampus ? 'Sur campus' : 'Hors campus'}</span>
                      </span>
                      <span className="tabular text-sm text-muted">
                        {formatDuration(week.byJob.find((b) => b.job.id === j.id)?.minutes ?? 0)}
                      </span>
                      <Pencil size={16} className="shrink-0 text-muted" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-7 flex flex-col gap-2 pb-16">
            <button type="button" onClick={() => setMode({ type: 'breaks' })} className="flex items-center gap-3 rounded-2xl bg-card p-4 text-left font-semibold">
              <span aria-hidden>🏖️</span>
              <span className="flex-1">Congés scolaires</span>
              <span className="text-sm text-muted">{breaks.length}</span>
              <ChevronRight size={18} className="text-muted" aria-hidden />
            </button>
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={() => void saveFile(`mallet-heures-${today}.csv`, hoursToCsv(entries, jobs), 'text/csv;charset=utf-8')}
              className="flex items-center gap-3 rounded-2xl bg-card p-4 text-left font-semibold disabled:opacity-50"
            >
              <Download size={18} aria-hidden />
              <span className="flex-1">Exporter tout l'historique (CSV)</span>
            </button>
          </section>
        </>
      )}

      {!loading && (
        <Fab onClick={() => setMode(jobs.length === 0 ? { type: 'job' } : { type: 'entry' })} label="Ajouter des heures" />
      )}

      <Sheet open={mode.type === 'entry'} title={mode.type === 'entry' && mode.entry ? 'Modifier les heures' : 'Ajouter des heures'} onClose={close}>
        {mode.type === 'entry' && (
          <WorkEntryForm
            jobs={jobs}
            entries={entries}
            breaks={breaks}
            initial={mode.entry}
            defaultDate={isCurrentWeek ? today : monday}
            onDone={close}
          />
        )}
      </Sheet>
      <Sheet open={mode.type === 'job'} title={mode.type === 'job' && mode.job ? "Modifier l'emploi" : 'Nouvel emploi'} onClose={close}>
        {mode.type === 'job' && <JobForm initial={mode.job} entries={entries} onDone={close} />}
      </Sheet>
      <Sheet open={mode.type === 'breaks'} title="Congés scolaires" onClose={close}>
        <BreaksEditor breaks={breaks} />
      </Sheet>
    </>
  );
}

const BAR_COLOR = { ok: 'bg-brand-teal', warning: 'bg-brand-yellow', over: 'bg-expense', suspended: 'bg-brand-lavender' };

function WeekCard({ week }: { week: WeekSummary }) {
  const { status, offCampusMinutes, onCampusMinutes, remainingMinutes, overMinutes } = week;
  const percent = Math.min(100, Math.round((offCampusMinutes / WEEKLY_LIMIT_MINUTES) * 100));
  return (
    <>
      <section className="mt-3 rounded-3xl bg-hero p-5 text-white">
        <p className="text-sm text-white/70">Hors campus</p>
        <p className="tabular mt-1 text-4xl font-extrabold">
          {formatDuration(offCampusMinutes)}
          {status !== 'suspended' && <span className="text-base font-semibold text-white/70"> / 24 h</span>}
        </p>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-label="Heures hors campus sur 24 h"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className={`h-full rounded-full ${BAR_COLOR[status]}`} style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 flex justify-between gap-2 text-sm text-white/70">
          <span>
            {status === 'suspended'
              ? 'Congé : pas de limite cette semaine'
              : status === 'over'
                ? `${formatDuration(overMinutes)} de trop`
                : `Il reste ${formatDuration(remainingMinutes)}`}
          </span>
          {onCampusMinutes > 0 && <span>Sur campus : {formatDuration(onCampusMinutes)}</span>}
        </p>
      </section>

      {status === 'warning' && (
        <p role="alert" className="mt-3 flex gap-2 rounded-2xl bg-brand-yellow/25 p-3 text-sm font-semibold">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          {remainingMinutes === 0
            ? 'Tu as atteint la limite de 24 h hors campus.'
            : `Tu approches de la limite : il reste ${formatDuration(remainingMinutes)} hors campus.`}
        </p>
      )}
      {status === 'over' && (
        <p role="alert" className="mt-3 flex gap-2 rounded-2xl bg-expense/10 p-3 text-sm font-semibold text-expense">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          Limite de 24 h dépassée de {formatDuration(overMinutes)}. Cela peut poser problème pour ton permis d'études.
        </p>
      )}
    </>
  );
}
