import { ChevronRight, CircleAlert } from 'lucide-react';
import { useCallback, useState } from 'react';
import { LoanCapForm } from '../components/loans/LoanCapForm';
import { LoanEntryForm } from '../components/loans/LoanEntryForm';
import { PersonDetail } from '../components/loans/PersonDetail';
import { Fab } from '../components/ui/Fab';
import { Sheet } from '../components/ui/Sheet';
import type { LoanEntry } from '../domain/types';
import { useLoans } from '../hooks/useLoans';
import { formatCad } from '../lib/format';

type Mode =
  | { type: 'closed' }
  | { type: 'cap' }
  | { type: 'person'; personId: string }
  | { type: 'edit'; personId: string; entry: LoanEntry }
  | { type: 'entry'; personId?: string; entryType: LoanEntry['type'] };

export function Loans() {
  const { balances, owedCents, capCents, cap, loading, error } = useLoans();
  const [mode, setMode] = useState<Mode>({ type: 'closed' });
  const close = useCallback(() => setMode({ type: 'closed' }), []);
  const selected = mode.type === 'person' ? balances.find((b) => b.person.id === mode.personId) : undefined;

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Prêts</h1>

      <section className="rounded-3xl bg-hero p-5 text-white">
        <p className="text-sm text-white/70">On me doit</p>
        <p className="tabular mt-1 text-4xl font-extrabold">{formatCad(owedCents)}</p>
        <div
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-label="Part du plafond de prêt utilisée"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(100, Math.round(cap.ratio * 100))}
        >
          <div
            className={`h-full rounded-full ${cap.exceeded ? 'bg-expense' : 'bg-brand-pink'}`}
            style={{ width: `${Math.min(100, cap.ratio * 100)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-white/70">Plafond : {formatCad(capCents)}</span>
          <button type="button" onClick={() => setMode({ type: 'cap' })} className="-my-2 py-2 font-semibold">
            Modifier
          </button>
        </div>
      </section>

      {cap.exceeded && (
        <p role="alert" className="mt-3 flex gap-2 rounded-2xl bg-expense/10 p-3 text-sm font-semibold text-expense">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          Plafond dépassé de {formatCad(cap.overCents)}. Mieux vaut attendre un remboursement avant de prêter à nouveau.
        </p>
      )}

      <div className="mt-6">
        {error ? (
          <p role="alert" className="text-expense">
            Erreur de chargement : {error}
          </p>
        ) : loading ? (
          <p className="text-muted">Chargement…</p>
        ) : balances.length === 0 ? (
          <p className="rounded-3xl bg-card p-6 text-center text-muted">
            Aucun prêt. Touche + pour noter l'argent que tu prêtes.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {balances.map((b) => (
              <li key={b.person.id}>
                <button
                  type="button"
                  onClick={() => setMode({ type: 'person', personId: b.person.id })}
                  className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-pink/25 font-bold" aria-hidden>
                    {b.person.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{b.person.name}</span>
                    <span className="tabular block text-sm text-muted">
                      Prêté {formatCad(b.lentCents)} · remboursé {formatCad(b.repaidCents)}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    {b.dueCents > 0 ? (
                      <span className="tabular font-bold">{formatCad(b.dueCents)}</span>
                    ) : b.dueCents === 0 ? (
                      <span className="text-sm font-semibold text-income">Réglé</span>
                    ) : (
                      <span className="tabular text-sm font-semibold text-muted">{formatCad(-b.dueCents)} en trop</span>
                    )}
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">Les prêts ne comptent pas dans les dépenses ni dans le solde du mois.</p>

      <Fab onClick={() => setMode({ type: 'entry', entryType: 'loan' })} label="Nouveau prêt" />

      <Sheet open={mode.type === 'cap'} title="Plafond de prêt" onClose={close}>
        <LoanCapForm capCents={capCents} onDone={close} />
      </Sheet>
      <Sheet open={selected !== undefined} title={selected?.person.name ?? ''} onClose={close}>
        {selected && (
          <PersonDetail
            balance={selected}
            onAdd={(entryType) => setMode({ type: 'entry', personId: selected.person.id, entryType })}
            onEdit={(entry) => setMode({ type: 'edit', personId: selected.person.id, entry })}
            onDeleted={close}
          />
        )}
      </Sheet>
      <Sheet open={mode.type === 'edit'} title="Modifier le mouvement" onClose={close}>
        {mode.type === 'edit' && (
          <LoanEntryForm
            balances={balances}
            owedCents={owedCents}
            capCents={capCents}
            initialPersonId={mode.personId}
            entry={mode.entry}
            onDone={() => setMode({ type: 'person', personId: mode.personId })}
          />
        )}
      </Sheet>
      <Sheet open={mode.type === 'entry'} title="Prêt ou remboursement" onClose={close}>
        {mode.type === 'entry' && (
          <LoanEntryForm
            balances={balances}
            owedCents={owedCents}
            capCents={capCents}
            initialPersonId={mode.personId}
            initialType={mode.entryType}
            onDone={close}
          />
        )}
      </Sheet>
    </>
  );
}
