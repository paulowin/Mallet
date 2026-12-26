import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addJob, deleteJob, updateJob } from '../../data/repositories/hours';
import type { Job, WorkEntry } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { Segmented } from '../ui/Segmented';

const PLACES = [
  { value: 'off', label: 'Hors campus' },
  { value: 'on', label: 'Sur campus' },
] as const;

interface Props {
  initial?: Job;
  entries: WorkEntry[];
  onDone: () => void;
}

export function JobForm({ initial, entries, onDone }: Props) {
  const { uid } = useUser();
  const [name, setName] = useState(initial?.name ?? '');
  const [place, setPlace] = useState<'off' | 'on'>(initial?.onCampus ? 'on' : 'off');
  const [error, setError] = useState<string>();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Donne un nom à l'emploi.");
    const input = { name: name.trim(), onCampus: place === 'on' };
    if (initial) updateJob(uid, initial.id, input);
    else addJob(uid, input);
    onDone();
  }

  function remove() {
    if (!initial) return;
    const ids = entries.filter((e) => e.jobId === initial.id).map((e) => e.id);
    const detail = ids.length > 0 ? ` et ses ${ids.length} saisies d'heures` : '';
    if (!window.confirm(`Supprimer « ${initial.name} »${detail} ? C'est définitif.`)) return;
    deleteJob(uid, initial.id, ids);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Nom</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Ex. : Chargé de TP"
          className="rounded-2xl bg-field px-4 py-3 outline-none"
        />
      </label>
      <Segmented label="Lieu" value={place} options={PLACES} onChange={setPlace} />
      <p className="text-sm text-muted">
        {place === 'off' ? 'Ces heures comptent dans la limite de 24 h.' : 'Ces heures ne comptent pas dans la limite de 24 h.'}
        {initial && ' Le changement touche aussi les heures déjà saisies.'}
      </p>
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
          {initial ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  );
}
