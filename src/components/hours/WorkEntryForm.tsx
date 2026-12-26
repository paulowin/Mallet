import { CircleAlert, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addWorkEntry, deleteWorkEntry, updateWorkEntry } from '../../data/repositories/hours';
import { isValidIsoDate } from '../../domain/dates';
import { formatDuration, parseDuration, weekSummary } from '../../domain/hours';
import { centsToInput } from '../../domain/money';
import type { BreakPeriod, Job, WorkEntry } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';

const fieldClass = 'min-w-0 rounded-2xl bg-field px-4 py-3 outline-none';

interface Props {
  jobs: Job[];
  entries: WorkEntry[];
  breaks: BreakPeriod[];
  initial?: WorkEntry;
  defaultDate: string;
  onDone: () => void;
}

export function WorkEntryForm({ jobs, entries, breaks, initial, defaultDate, onDone }: Props) {
  const { uid } = useUser();
  const [jobId, setJobId] = useState(initial?.jobId ?? (jobs.length === 1 ? jobs[0]!.id : undefined));
  // Heures décimales avec virgule : 450 min → « 7,5 »
  const [raw, setRaw] = useState(initial ? centsToInput(Math.round((initial.minutes * 100) / 60)) : '');
  const [date, setDate] = useState(initial?.date ?? defaultDate);
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState<string>();

  // Champ non touché : on garde les minutes exactes (7 h 05 ne s'écrit pas juste en décimales).
  const [touched, setTouched] = useState(false);
  const minutes = initial && !touched ? initial.minutes : parseDuration(raw);

  // Bilan de la semaine si on enregistre, pour prévenir avant.
  const others = entries.filter((e) => e.id !== initial?.id);
  const preview =
    jobId && minutes !== null && isValidIsoDate(date)
      ? weekSummary(date, [...others, { id: 'apercu', jobId, date, minutes, createdAt: 0 }], jobs, breaks)
      : undefined;
  const isOffCampus = !jobs.find((j) => j.id === jobId)?.onCampus;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!jobId) return setError('Choisis un emploi.');
    if (minutes === null) return setError('Durée invalide. Exemple : 7,5 pour 7 h 30.');
    if (!isValidIsoDate(date)) return setError('Date invalide.');
    const sameDay = others.filter((o) => o.date === date).reduce((s, o) => s + o.minutes, 0);
    if (sameDay + minutes > 24 * 60) return setError(`Tu as déjà ${formatDuration(sameDay)} ce jour-là : ça dépasse 24 h.`);
    const input = { jobId, date, minutes, note };
    if (initial) updateWorkEntry(uid, initial.id, input);
    else addWorkEntry(uid, input);
    onDone();
  }

  function remove() {
    if (!initial || !window.confirm(`Supprimer ces ${formatDuration(initial.minutes)} ?`)) return;
    deleteWorkEntry(uid, initial.id);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Emploi</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Emploi">
          {jobs.map((j) => (
            <button
              key={j.id}
              type="button"
              aria-pressed={j.id === jobId}
              onClick={() => setJobId(j.id)}
              className={`rounded-full border px-3 py-2 text-sm font-semibold ${
                j.id === jobId ? 'border-ink bg-ink text-card' : 'border-line'
              }`}
            >
              {j.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Durée (heures)</span>
          <input
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value);
              setTouched(true);
            }}
            inputMode="decimal"
            autoComplete="off"
            placeholder="Ex. : 7,5"
            className={`tabular ${fieldClass}`}
          />
          {minutes !== null && <span className="tabular px-1 text-sm text-muted">= {formatDuration(minutes)}</span>}
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Note (facultatif)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={fieldClass} />
      </label>

      {preview && isOffCampus && (preview.status === 'warning' || preview.status === 'over') && (
        <p
          role="status"
          className={`flex gap-2 rounded-2xl p-3 text-sm ${
            preview.status === 'over' ? 'bg-expense/10 font-semibold text-expense' : 'bg-brand-yellow/25'
          }`}
        >
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Avec ces heures, tu seras à {formatDuration(preview.offCampusMinutes)} hors campus cette semaine-là
            {preview.status === 'over' ? `, ${formatDuration(preview.overMinutes)} au-dessus de la limite.` : ' sur 24 h.'}
          </span>
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-expense">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        {initial && (
          <button type="button" onClick={remove} className="flex items-center gap-1 rounded-2xl bg-expense/10 px-4 py-3 font-semibold text-expense">
            <Trash2 size={18} /> Supprimer
          </button>
        )}
        <button type="submit" className="flex-1 rounded-2xl bg-ink py-3 font-bold text-card">
          Enregistrer
        </button>
      </div>
    </form>
  );
}
