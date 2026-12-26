import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { updateSettings } from '../../data/repositories/settings';
import { isValidIsoDate } from '../../domain/dates';
import type { BreakPeriod } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { formatDate } from '../../lib/format';

const fieldClass = 'min-w-0 rounded-2xl bg-field px-4 py-3 outline-none';

/** Congés scolaires : la limite de 24 h est suspendue pendant ces semaines. */
export function BreaksEditor({ breaks }: { breaks: BreakPeriod[] }) {
  const { uid } = useUser();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [error, setError] = useState<string>();

  const save = (list: BreakPeriod[]) => updateSettings(uid, { breakPeriods: list });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!isValidIsoDate(start) || !isValidIsoDate(end)) return setError('Choisis les deux dates.');
    if (end < start) return setError('La fin doit être après le début.');
    save([...breaks, { start, end }].sort((a, b) => a.start.localeCompare(b.start)));
    setStart('');
    setEnd('');
    setError(undefined);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        La limite de 24 h est suspendue pour une semaine si ses 7 jours, du lundi au dimanche, sont en congé.
      </p>
      {breaks.length > 0 && (
        <ul className="divide-y divide-line">
          {breaks.map((b) => (
            <li key={`${b.start}-${b.end}`} className="flex items-center gap-2 py-2">
              <span className="flex-1 text-sm font-semibold">
                Du {formatDate(b.start)} au {formatDate(b.end)}
              </span>
              <button
                type="button"
                onClick={() => save(breaks.filter((x) => x !== b))}
                aria-label={`Supprimer le congé du ${formatDate(b.start)}`}
                className="p-2 text-muted"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-sm font-semibold text-muted">Premier jour</span>
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={fieldClass} />
          </label>
          <label className="flex min-w-0 flex-col gap-1">
            <span className="text-sm font-semibold text-muted">Dernier jour</span>
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={fieldClass} />
          </label>
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-expense">
            {error}
          </p>
        )}
        <button type="submit" className="rounded-2xl bg-ink py-3 font-bold text-card">
          Ajouter le congé
        </button>
      </form>
    </div>
  );
}
