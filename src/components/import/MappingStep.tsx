import { useMemo } from 'react';
import { columnLabels, readLine, type ColumnMapping, type DateFormat } from '../../domain/csv';
import { formatDate, formatSignedCad } from '../../lib/format';
import { Segmented } from '../ui/Segmented';

const MODES = [
  { value: 'single', label: 'Une colonne' },
  { value: 'split', label: 'Retrait et dépôt' },
] as const;

const SIGNS = [
  { value: 'expense', label: 'Une sortie' },
  { value: 'income', label: 'Une entrée' },
] as const;

const DATE_FORMATS: { value: DateFormat; label: string }[] = [
  { value: 'ymd', label: 'Année/mois/jour (2026/12/31)' },
  { value: 'dmy', label: 'Jour/mois/année (31/12/2026)' },
  { value: 'mdy', label: 'Mois/jour/année (12/31/2026)' },
];

const PREVIEW_LINES = 4;

interface Props {
  rows: string[][];
  mapping: ColumnMapping;
  onChange: (m: ColumnMapping) => void;
  onNext: () => void;
}

/** Choix des colonnes, avec un aperçu qui se met à jour. */
export function MappingStep({ rows, mapping, onChange, onNext }: Props) {
  const labels = useMemo(() => columnLabels(rows, mapping), [rows, mapping]);
  const lines = useMemo(() => rows.map((r) => readLine(r, mapping)).filter((l) => l !== null), [rows, mapping]);
  const set = (changes: Partial<ColumnMapping>) => onChange({ ...mapping, ...changes });

  const column = (label: string, key: 'date' | 'description' | 'amount' | 'withdrawal' | 'deposit') => (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-sm font-semibold text-muted">{label}</span>
      <select
        value={mapping[key]}
        onChange={(e) => set({ [key]: Number(e.target.value) })}
        className="min-w-0 rounded-2xl bg-field px-4 py-3 outline-none"
      >
        {labels.map((l, i) => (
          <option key={i} value={i}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-3xl bg-card p-4">
        <h2 className="text-lg font-bold">Colonnes du fichier</h2>
        {column('Date', 'date')}
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Format de la date</span>
          <select
            value={mapping.dateFormat}
            onChange={(e) => set({ dateFormat: e.target.value as DateFormat })}
            className="min-w-0 rounded-2xl bg-field px-4 py-3 outline-none"
          >
            {DATE_FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        {column('Description', 'description')}
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-muted">Montants</span>
          <Segmented label="Montants" value={mapping.amountMode} options={MODES} onChange={(amountMode) => set({ amountMode })} />
        </div>
        {mapping.amountMode === 'split' ? (
          <div className="grid grid-cols-2 gap-3">
            {column('Retrait', 'withdrawal')}
            {column('Dépôt', 'deposit')}
          </div>
        ) : (
          <>
            {column('Montant', 'amount')}
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-muted">Un montant positif est…</span>
              <Segmented
                label="Un montant positif est"
                value={mapping.positiveIs}
                options={SIGNS}
                onChange={(positiveIs) => set({ positiveIs })}
              />
            </div>
          </>
        )}
      </section>

      <section className="rounded-3xl bg-card p-4">
        <h2 className="text-lg font-bold">Aperçu</h2>
        {lines.length === 0 ? (
          <p role="alert" className="mt-2 text-sm font-semibold text-expense">
            Aucune ligne lisible avec ces colonnes. Vérifie la date et le montant.
          </p>
        ) : (
          <>
            <p className="mb-2 text-sm text-muted">Vérifie que les sorties et les entrées sont dans le bon sens.</p>
            <ul className="divide-y divide-line">
              {lines.slice(0, PREVIEW_LINES).map((l, i) => (
                <li key={i} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{l.description || 'Sans description'}</span>
                    <span className="block text-sm text-muted">{formatDate(l.date)}</span>
                  </span>
                  <span className={`tabular shrink-0 font-bold ${l.kind === 'income' ? 'text-income' : 'text-expense'}`}>
                    {formatSignedCad(l.amountCents, l.kind)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <button
        type="button"
        onClick={onNext}
        disabled={lines.length === 0}
        className="rounded-2xl bg-ink py-3 font-bold text-card disabled:opacity-40"
      >
        Continuer avec {lines.length} ligne{lines.length > 1 ? 's' : ''}
      </button>
    </div>
  );
}
