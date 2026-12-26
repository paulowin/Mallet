import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeText, type ImportRow } from '../../domain/importer';
import { useSharedData } from '../../hooks/DataProvider';
import { formatShortDate, formatSignedCad } from '../../lib/format';
import { CategoryGrid } from '../transactions/fields';
import { CategoryIcon } from '../ui/CategoryIcon';
import { Segmented } from '../ui/Segmented';
import { Sheet } from '../ui/Sheet';

type Tab = 'new' | 'duplicate' | 'ignored';
const tabOf = (r: ImportRow): Tab => (r.status === 'new' ? 'new' : r.status === 'ignored' ? 'ignored' : 'duplicate');

const EMPTY: Record<Tab, string> = {
  new: 'Rien de nouveau dans ce relevé.',
  duplicate: 'Aucun doublon.',
  ignored: 'Aucune ligne ignorée.',
};
const HELP: Record<Tab, string> = {
  new: 'Touche une ligne pour changer sa catégorie. Décoche celles que tu ne veux pas.',
  duplicate: 'Ces lignes sont sans doute déjà dans Mallet. Coche celles qui n’y sont pas vraiment.',
  ignored: 'Une règle dit d’ignorer ces lignes, comme les paiements de ta carte.',
};

interface Props {
  rows: ImportRow[];
  onImport: (rows: ImportRow[]) => void;
}

/** Dernière vérification : quoi importer, et dans quelle catégorie. */
export function ReviewStep({ rows, onImport }: Props) {
  const { categories, categoryById } = useSharedData();
  const [tab, setTab] = useState<Tab>('new');
  /** Choix faits à la main, par identifiant de ligne. */
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [categoryOf, setCategoryOf] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<ImportRow | null>(null);

  const isChecked = (r: ImportRow) => checked[r.id] ?? r.status === 'new';
  const selected = rows.filter((r) => r.status !== 'imported' && isChecked(r));
  const visible = rows.filter((r) => tabOf(r) === tab);
  const count = (t: Tab) => rows.filter((r) => tabOf(r) === t).length;
  const unsorted = selected.filter((r) => !r.sorted && !categoryOf[r.id]).length;

  const sameText = useMemo(
    () => (editing ? rows.filter((r) => r.kind === editing.kind && normalizeText(r.description) === normalizeText(editing.description)) : []),
    [editing, rows],
  );

  function choose(categoryId: string) {
    // Toutes les lignes avec le même texte reçoivent la même catégorie.
    setCategoryOf((prev) => ({ ...prev, ...Object.fromEntries(sameText.map((r) => [r.id, categoryId])) }));
    setEditing(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Lignes à afficher"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'new', label: `Nouvelles (${count('new')})` },
          { value: 'duplicate', label: `Doublons (${count('duplicate')})` },
          { value: 'ignored', label: `Ignorées (${count('ignored')})` },
        ]}
      />
      <p className="text-sm text-muted">{HELP[tab]}</p>

      {visible.length === 0 ? (
        <p className="rounded-3xl bg-card p-6 text-center text-muted">{EMPTY[tab]}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((r) => {
            const category = categoryById.get(categoryOf[r.id] ?? r.categoryId);
            const toSort = !r.sorted && !categoryOf[r.id];
            const already = r.status === 'imported';
            return (
              <li key={r.id} className={`flex items-center rounded-2xl bg-card ${already || !isChecked(r) ? 'opacity-60' : ''}`}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!already && isChecked(r)}
                  aria-label={`Importer ${r.description}`}
                  disabled={already}
                  onClick={() => setChecked((prev) => ({ ...prev, [r.id]: !isChecked(r) }))}
                  className="self-stretch px-3"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-lg border-2 ${
                      !already && isChecked(r) ? 'border-ink bg-ink text-card' : 'border-line'
                    }`}
                  >
                    {!already && isChecked(r) && <Check size={16} strokeWidth={3} />}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={already}
                  onClick={() => setEditing(r)}
                  className="flex min-w-0 flex-1 items-center gap-3 py-3 pr-3 text-left"
                >
                  <CategoryIcon category={category} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.description || 'Sans description'}</span>
                    <span className="block truncate text-xs text-muted">
                      {formatShortDate(r.date)} ·{' '}
                      {already ? (
                        'déjà importée'
                      ) : r.status === 'ignored' && !isChecked(r) ? (
                        'ignorée'
                      ) : toSort ? (
                        <span className="font-bold text-brand-blue">à classer</span>
                      ) : (
                        category?.name
                      )}
                    </span>
                    {r.similarTo && (
                      <span className="block text-xs text-muted">
                        Ressemble à : {r.similarTo.note || categoryById.get(r.similarTo.categoryId)?.name || 'une transaction'}, {formatShortDate(r.similarTo.date)}
                      </span>
                    )}
                  </span>
                  <span className={`tabular shrink-0 text-sm font-bold ${r.kind === 'income' ? 'text-income' : 'text-expense'}`}>
                    {formatSignedCad(r.amountCents, r.kind)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="sticky bottom-24 z-20">
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => onImport(selected.map((r) => ({ ...r, categoryId: categoryOf[r.id] ?? r.categoryId })))}
          className="w-full rounded-2xl bg-ink py-3 font-bold text-card shadow-lg disabled:bg-field disabled:text-muted"
        >
          {selected.length === 0 ? 'Rien à importer' : `Importer ${selected.length} transaction${selected.length > 1 ? 's' : ''}`}
          {unsorted > 0 && <span className="block text-xs font-medium opacity-70">dont {unsorted} à classer, mise{unsorted > 1 ? 's' : ''} dans « Autre »</span>}
        </button>
      </div>

      <Sheet open={editing !== null} title="Choisir la catégorie" onClose={() => setEditing(null)}>
        {editing && (
          <>
            <p className="mb-1 font-semibold break-words">{editing.description}</p>
            {sameText.length > 1 && (
              <p className="mb-3 text-sm text-muted">S'applique aux {sameText.length} lignes qui ont ce même texte.</p>
            )}
            <CategoryGrid
              categories={categories.filter((c) => c.kind === editing.kind && !c.archived)}
              selectedId={categoryOf[editing.id] ?? editing.categoryId}
              onSelect={choose}
            />
          </>
        )}
      </Sheet>
    </div>
  );
}
