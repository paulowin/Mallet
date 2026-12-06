import { ArrowDown, ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TransactionList } from '../components/transactions/TransactionList';
import { useTransactionSheets } from '../components/transactions/useTransactionSheets';
import { Fab } from '../components/ui/Fab';
import { currentMonth } from '../domain/dates';
import { computeTotals } from '../domain/transactions';
import { useUser } from '../hooks/AuthProvider';
import { useMonthTransactions } from '../hooks/useMonthTransactions';
import { formatCad, formatMonthLabel } from '../lib/format';

function greeting(now = new Date()): string {
  return now.getHours() < 18 ? 'Bonjour' : 'Bonsoir';
}

export function Home() {
  const user = useUser();
  const month = currentMonth();
  const { transactions, loading } = useMonthTransactions(month);
  const sheets = useTransactionSheets();
  const totals = computeTotals(transactions);
  const firstName = user.displayName?.split(' ')[0] ?? '';

  return (
    <>
      <header className="mb-5 flex items-center gap-3">
        {user.photoURL ? (
          <img src={user.photoURL} alt="" className="h-11 w-11 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-yellow font-bold text-[#242424]">
            {firstName.charAt(0) || 'M'}
          </span>
        )}
        <div>
          <p className="text-sm text-muted">{greeting()} !</p>
          <p className="text-lg font-bold">{firstName || 'Mallet'}</p>
        </div>
      </header>

      {/* Carte de solde, inspirée de la carte « Total Balance » de Financy */}
      <section className="relative overflow-hidden rounded-3xl bg-hero p-5 text-white">
        <span className="absolute -top-8 -right-6 h-24 w-24 rounded-full bg-brand-blue" aria-hidden />
        <span className="absolute top-8 -right-8 h-16 w-16 rounded-full bg-brand-yellow" aria-hidden />
        <span className="absolute -bottom-10 -left-6 h-20 w-20 rounded-full bg-brand-teal" aria-hidden />
        <p className="relative text-sm text-white/70 first-letter:uppercase">Solde de {formatMonthLabel(month)}</p>
        <p className={`tabular relative mt-1 text-4xl font-extrabold ${totals.balanceCents < 0 ? 'text-brand-pink' : ''}`}>
          {formatCad(totals.balanceCents)}
        </p>
      </section>

      <section className="mt-2 grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-white/10 text-white">
        <div className="flex items-center gap-2 bg-hero p-4">
          <ArrowDown className="text-income" size={22} />
          <div>
            <p className="text-xs text-white/70">Entrées</p>
            <p className="tabular font-bold">{formatCad(totals.incomeCents)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-hero p-4">
          <ArrowUp className="text-expense" size={22} />
          <div>
            <p className="text-xs text-white/70">Sorties</p>
            <p className="tabular font-bold">{formatCad(totals.expenseCents)}</p>
          </div>
        </div>
      </section>

      <section className="mt-7">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Transactions</h2>
          <Link to="/transactions" className="text-sm font-semibold text-brand-blue">
            Voir tout
          </Link>
        </div>
        {loading ? (
          <p className="text-muted">Chargement…</p>
        ) : transactions.length === 0 ? (
          <EmptyState onAdd={sheets.openQuick} />
        ) : (
          <TransactionList transactions={transactions} onSelect={sheets.openEdit} limit={5} />
        )}
      </section>

      <Fab onClick={sheets.openQuick} label="Ajout rapide" />
      {sheets.element}
    </>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="rounded-3xl bg-card p-6 text-center">
      <p className="text-3xl">🪙</p>
      <p className="mt-2 font-semibold">Aucune transaction ce mois-ci</p>
      <button type="button" onClick={onAdd} className="mt-3 text-sm font-semibold text-brand-blue">
        Ajouter la première
      </button>
    </div>
  );
}
