import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { TransactionList } from '../components/transactions/TransactionList';
import { useTransactionSheets } from '../components/transactions/useTransactionSheets';
import { Fab } from '../components/ui/Fab';
import { MonthSwitcher } from '../components/ui/MonthSwitcher';
import { currentMonth } from '../domain/dates';
import { computeTotals } from '../domain/transactions';
import { useMonthTransactions } from '../hooks/useMonthTransactions';
import { formatCad } from '../lib/format';

export function Transactions() {
  const [month, setMonth] = useState(currentMonth);
  const { transactions, loading, pending, error } = useMonthTransactions(month);
  const sheets = useTransactionSheets();
  const totals = computeTotals(transactions);

  return (
    <>
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transactions</h1>
        {pending && (
          <span className="flex items-center gap-1 text-xs text-muted" title="En attente de synchronisation">
            <RefreshCw size={12} className="animate-spin" /> synchro
          </span>
        )}
      </header>

      <MonthSwitcher month={month} onChange={setMonth} />

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat label="Entrées" value={formatCad(totals.incomeCents)} className="text-income" />
        <Stat label="Sorties" value={formatCad(totals.expenseCents)} className="text-expense" />
        <Stat label="Solde" value={formatCad(totals.balanceCents)} />
      </dl>

      <div className="mt-6">
        {error ? (
          <p role="alert" className="text-expense">
            Erreur de chargement : {error}
          </p>
        ) : loading ? (
          <p className="text-muted">Chargement…</p>
        ) : transactions.length === 0 ? (
          <p className="py-10 text-center text-muted">Aucune transaction pour ce mois.</p>
        ) : (
          <TransactionList transactions={transactions} onSelect={sheets.openEdit} />
        )}
      </div>

      <Fab onClick={sheets.openNew} label="Nouvelle transaction" />
      {sheets.element}
    </>
  );
}

function Stat({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-2xl bg-card px-2 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`tabular mt-0.5 text-sm font-bold ${className}`}>{value}</dd>
    </div>
  );
}
