import { Ban, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RuleForm } from '../components/import/RuleForm';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { Fab } from '../components/ui/Fab';
import { Sheet } from '../components/ui/Sheet';
import type { ImportRule } from '../domain/types';
import { useSharedData } from '../hooks/DataProvider';
import { useImportRules } from '../hooks/useImportRules';

type Editing = { type: 'closed' } | { type: 'new' } | { type: 'edit'; rule: ImportRule };

export function ImportRulesPage() {
  const { categoryById } = useSharedData();
  const { rules, error } = useImportRules();
  const [editing, setEditing] = useState<Editing>({ type: 'closed' });
  const close = () => setEditing({ type: 'closed' });

  return (
    <>
      <header className="mb-2 flex items-center gap-2">
        <Link to="/plus/import" aria-label="Retour" className="-ml-2 p-2">
          <ChevronLeft size={22} />
        </Link>
        <h1 className="flex-1 text-2xl font-bold">Règles de classement</h1>
      </header>
      <p className="mb-4 text-sm text-muted">
        Elles servent aux prochains imports. Si plusieurs règles conviennent, le mot-clé le plus long l'emporte.
      </p>

      {error ? (
        <p role="alert" className="text-expense">
          Erreur de chargement : {error}
        </p>
      ) : rules === null ? (
        <p className="text-muted">Chargement…</p>
      ) : rules.length === 0 ? (
        <p className="rounded-3xl bg-card p-6 text-center text-muted">Aucune règle. Touche + pour en créer une.</p>
      ) : (
        <ul className="flex flex-col gap-2 pb-16">
          {rules.map((r) => {
            const category = r.categoryId ? categoryById.get(r.categoryId) : undefined;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => setEditing({ type: 'edit', rule: r })}
                  className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left"
                >
                  {r.action === 'ignore' ? (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-field text-muted">
                      <Ban size={20} aria-hidden />
                    </span>
                  ) : (
                    <CategoryIcon category={category} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {r.action === 'ignore' ? 'Ignorer' : (category?.name ?? 'Catégorie supprimée')}
                    </span>
                    <span className="block text-sm break-words text-muted">{r.keywords.join(', ')}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Fab onClick={() => setEditing({ type: 'new' })} label="Nouvelle règle" />
      <Sheet open={editing.type === 'new'} title="Nouvelle règle" onClose={close}>
        {editing.type === 'new' && <RuleForm onDone={close} />}
      </Sheet>
      <Sheet open={editing.type === 'edit'} title="Modifier la règle" onClose={close}>
        {editing.type === 'edit' && <RuleForm initial={editing.rule} onDone={close} />}
      </Sheet>
    </>
  );
}
