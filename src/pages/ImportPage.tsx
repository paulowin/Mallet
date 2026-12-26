import { ChevronLeft, ChevronRight, FileUp } from 'lucide-react';
import { useMemo, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { MappingStep } from '../components/import/MappingStep';
import { ReviewStep } from '../components/import/ReviewStep';
import { getAllTransactions, importTransactions } from '../data/repositories/transactions';
import { decodeCsv, guessMapping, parseCsv, readLine, type ColumnMapping } from '../domain/csv';
import { getAccount } from '../domain/defaults';
import { buildImportRows, type ImportRow } from '../domain/importer';
import type { AccountId, Transaction } from '../domain/types';
import { useUser } from '../hooks/AuthProvider';
import { useSharedData } from '../hooks/DataProvider';
import { useImportRules } from '../hooks/useImportRules';

const IMPORT_ACCOUNTS = ['desjardins', 'mastercard'] as const satisfies readonly AccountId[];
const MAX_BYTES = 5 * 1024 * 1024;

type Step =
  | { type: 'file' }
  | { type: 'mapping'; rows: string[][]; existing: Transaction[] }
  | { type: 'review'; rows: string[][]; existing: Transaction[] }
  | { type: 'done'; count: number };

export function ImportPage() {
  const { uid } = useUser();
  const { categories } = useSharedData();
  const { rules, error: rulesError } = useImportRules();
  const [accountId, setAccountId] = useState<AccountId>('desjardins');
  const [step, setStep] = useState<Step>({ type: 'file' });
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [error, setError] = useState<string>();

  const importRows = useMemo(() => {
    if (step.type !== 'review' || !mapping || !rules) return [];
    const lines = step.rows.map((r) => readLine(r, mapping)).filter((l) => l !== null);
    return buildImportRows(lines, accountId, rules, step.existing, categories).sort((a, b) => b.date.localeCompare(a.date));
  }, [step, mapping, rules, accountId, categories]);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de rechoisir le même fichier
    if (!file) return;
    setError(undefined);
    try {
      if (file.size > MAX_BYTES) return setError('Ce fichier est trop gros pour un relevé (plus de 5 Mo).');
      const rows = parseCsv(decodeCsv(await file.arrayBuffer()));
      const guess = guessMapping(rows, accountId === 'mastercard');
      if (!guess) return setError("Je ne trouve aucune date dans ce fichier. Est-ce bien un relevé au format CSV ?");
      const existing = await getAllTransactions(uid);
      setMapping(guess);
      setStep({ type: 'mapping', rows, existing });
    } catch (err) {
      console.error('Lecture du relevé', err);
      setError("Impossible de lire ce fichier. Réessaie, ou télécharge-le à nouveau depuis AccèsD.");
    }
  }

  function doImport(rows: ImportRow[]) {
    importTransactions(uid, accountId, rows);
    setStep({ type: 'done', count: rows.length });
    window.scrollTo(0, 0);
  }

  function back() {
    if (step.type === 'review') setStep({ ...step, type: 'mapping' });
    else setStep({ type: 'file' });
  }

  return (
    <>
      <header className="mb-4 flex items-center gap-2">
        {step.type === 'mapping' || step.type === 'review' ? (
          <button type="button" onClick={back} aria-label="Étape précédente" className="-ml-2 p-2">
            <ChevronLeft size={22} />
          </button>
        ) : (
          <Link to="/plus" aria-label="Retour" className="-ml-2 p-2">
            <ChevronLeft size={22} />
          </Link>
        )}
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Importer un relevé</h1>
          {(step.type === 'mapping' || step.type === 'review') && (
            <p className="text-sm text-muted">{getAccount(accountId).name}</p>
          )}
        </div>
      </header>

      {rulesError && (
        <p role="alert" className="mb-4 text-expense">
          Erreur de chargement des règles : {rulesError}
        </p>
      )}

      {step.type === 'file' && (
        <div className="flex flex-col gap-4">
          <section className="rounded-3xl bg-card p-4">
            <h2 className="mb-3 text-lg font-bold">1. Quel compte ?</h2>
            <div role="radiogroup" aria-label="Compte" className="grid grid-cols-2 gap-2">
              {IMPORT_ACCOUNTS.map((id) => {
                const a = getAccount(id);
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={accountId === id}
                    onClick={() => setAccountId(id)}
                    className={`rounded-2xl border-2 bg-field p-3 text-sm font-semibold ${accountId === id ? 'border-ink' : 'border-transparent'}`}
                  >
                    <span className="block text-2xl" aria-hidden>
                      {a.icon}
                    </span>
                    {a.name}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl bg-card p-4">
            <h2 className="mb-1 text-lg font-bold">2. Quel fichier ?</h2>
            <p className="mb-3 text-sm text-muted">Le relevé au format CSV, téléchargé depuis AccèsD.</p>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-ink py-3 font-bold text-card focus-within:ring-2 focus-within:ring-brand-blue">
              <FileUp size={18} aria-hidden /> Choisir le fichier
              <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => void onFile(e)} className="sr-only" />
            </label>
            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-expense">
                {error}
              </p>
            )}
            <p className="mt-3 text-xs text-muted">
              Le fichier est lu sur ton appareil et n'est envoyé nulle part. Seules les transactions que tu choisis sont
              enregistrées.
            </p>
          </section>

          <Link to="/plus/regles-import" className="flex items-center gap-3 rounded-2xl bg-card p-4 font-semibold">
            <span aria-hidden>🏷️</span>
            <span className="flex-1">Règles de classement</span>
            <span className="text-sm text-muted">{rules?.length ?? ''}</span>
            <ChevronRight size={18} className="text-muted" aria-hidden />
          </Link>
        </div>
      )}

      {step.type === 'mapping' && mapping && (
        <MappingStep
          rows={step.rows}
          mapping={mapping}
          onChange={setMapping}
          onNext={() => {
            setStep({ ...step, type: 'review' });
            window.scrollTo(0, 0);
          }}
        />
      )}

      {step.type === 'review' &&
        (rules ? <ReviewStep rows={importRows} onImport={doImport} /> : <p className="text-muted">Chargement des règles…</p>)}

      {step.type === 'done' && (
        <section className="rounded-3xl bg-card p-6 text-center">
          <p className="text-4xl" aria-hidden>
            ✅
          </p>
          <p className="mt-2 text-lg font-bold">
            {step.count} transaction{step.count > 1 ? 's' : ''} importée{step.count > 1 ? 's' : ''}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link to="/transactions" className="rounded-2xl bg-ink py-3 font-bold text-card">
              Voir les transactions
            </Link>
            <button type="button" onClick={() => setStep({ type: 'file' })} className="rounded-2xl bg-field py-3 font-bold">
              Importer un autre relevé
            </button>
          </div>
        </section>
      )}
    </>
  );
}
