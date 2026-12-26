import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addImportRule, deleteImportRule, updateImportRule } from '../../data/repositories/importRules';
import type { ImportRule } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { useSharedData } from '../../hooks/DataProvider';
import { CategoryGrid } from '../transactions/fields';
import { Segmented } from '../ui/Segmented';

const ACTIONS = [
  { value: 'categorize', label: 'Classer' },
  { value: 'ignore', label: 'Ignorer' },
] as const;

export function RuleForm({ initial, onDone }: { initial?: ImportRule; onDone: () => void }) {
  const { uid } = useUser();
  const { categories } = useSharedData();
  const [raw, setRaw] = useState(initial?.keywords.join(', ') ?? '');
  const [action, setAction] = useState<ImportRule['action']>(initial?.action ?? 'categorize');
  const [categoryId, setCategoryId] = useState(initial?.categoryId);
  const [error, setError] = useState<string>();

  const active = categories.filter((c) => !c.archived);
  // Les deux catégories « Autre » (entrée et sortie) se ressemblent : on sépare les deux listes.
  const expenses = active.filter((c) => c.kind === 'expense');
  const incomes = active.filter((c) => c.kind === 'income');

  function submit(e: FormEvent) {
    e.preventDefault();
    const keywords = [...new Set(raw.split(',').map((k) => k.trim().toUpperCase()))].filter((k) => /[\p{L}\p{N}]/u.test(k));
    if (keywords.length === 0) return setError('Écris au moins un mot-clé.');
    if (keywords.length > 50) return setError('50 mots-clés au maximum par règle.');
    if (action === 'categorize' && !categoryId) return setError('Choisis une catégorie.');
    const input = { keywords, action, categoryId: action === 'categorize' ? categoryId : undefined };
    if (initial) updateImportRule(uid, initial.id, input);
    else addImportRule(uid, input);
    onDone();
  }

  function remove() {
    if (!initial || !window.confirm(`Supprimer la règle « ${initial.keywords.join(', ')} » ?`)) return;
    deleteImportRule(uid, initial.id);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Si la description contient</span>
        <input
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Ex. : IGA, METRO"
          autoCapitalize="characters"
          autoComplete="off"
          className="rounded-2xl bg-field px-4 py-3 outline-none"
        />
        <span className="text-xs text-muted">
          Sépare les mots-clés par des virgules : un seul suffit. L'étoile * remplace n'importe quel texte.
        </span>
      </label>
      <Segmented label="Action" value={action} options={ACTIONS} onChange={setAction} />
      {action === 'categorize' ? (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-muted">Sorties</span>
            <CategoryGrid categories={expenses} selectedId={categoryId} onSelect={setCategoryId} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-muted">Entrées</span>
            <CategoryGrid categories={incomes} selectedId={categoryId} onSelect={setCategoryId} />
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">Ces lignes ne seront pas importées, sauf si tu les coches toi-même.</p>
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
          {initial ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  );
}
