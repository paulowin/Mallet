import { ArrowDown, ArrowUp, CircleAlert, PiggyBank, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BudgetEditor } from '../components/dashboard/BudgetEditor';
import { BudgetList } from '../components/dashboard/BudgetList';
import { ExpenseDonut } from '../components/dashboard/ExpenseDonut';
import { MonthComparison } from '../components/dashboard/MonthComparison';
import { HoursAlert } from '../components/hours/HoursAlert';
import { OwedCard } from '../components/loans/OwedCard';
import { TransactionList } from '../components/transactions/TransactionList';
import { useTransactionSheets } from '../components/transactions/useTransactionSheets';
import { Fab } from '../components/ui/Fab';
import { MonthSwitcher } from '../components/ui/MonthSwitcher';
import { Sheet } from '../components/ui/Sheet';
import { currentMonth } from '../domain/dates';
import { savedInMonth } from '../domain/goals';
import { useUser } from '../hooks/AuthProvider';
import { useSharedData } from '../hooks/DataProvider';
import { useGoals } from '../hooks/useGoals';
import { useMonthSummary } from '../hooks/useMonthSummary';
import { formatCad, formatMonthLabel } from '../lib/format';

function greeting(now = new Date()): string {
  return now.getHours() < 18 ? 'Bonjour' : 'Bonsoir';
}

/** Écran principal : la vue du mois. */
export function Home() {
  const user = useUser();
  const { categoryById } = useSharedData();
  const [month, setMonth] = useState(currentMonth);
  const [editingBudgets, setEditingBudgets] = useState(false);
  const summary = useMonthSummary(month);
  const sheets = useTransactionSheets();
  const { totals } = summary;
  const savedCents = savedInMonth(useGoals().entries, month);
  const leftCents = totals.balanceCents - savedCents;
  const firstName = user.displayName?.split(' ')[0] ?? '';

  return (
    <>
      <header className="mb-4 flex items-center gap-3">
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

      <MonthSwitcher month={month} onChange={setMonth} />

      {summary.overBudget.length > 0 && (
        <div role="alert" className="mt-3 flex gap-2 rounded-2xl bg-expense/10 p-3 text-sm text-expense">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <p>
            <span className="font-bold">Budget dépassé : </span>
            {summary.overBudget
              .map((b) => `${b.category.name} (+${formatCad(-b.status.remainingCents)})`)
              .join(', ')}
          </p>
        </div>
      )}

      <HoursAlert />

      {/* Carte de solde, inspirée de la carte « Total Balance » de Financy */}
      <section className="relative mt-3 overflow-hidden rounded-3xl bg-hero p-5 text-white">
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
        {savedCents !== 0 && (
          <>
            <Link to="/objectifs" className="flex items-center gap-2 bg-hero p-4">
              <PiggyBank className="shrink-0 text-brand-lavender" size={22} aria-hidden />
              <div>
                <p className="text-xs text-white/70">{savedCents > 0 ? 'Mis de côté' : "Repris de l'épargne"}</p>
                <p className="tabular font-bold">{formatCad(Math.abs(savedCents))}</p>
              </div>
            </Link>
            <div className="flex items-center gap-2 bg-hero p-4">
              <Wallet className="shrink-0 text-brand-yellow" size={22} aria-hidden />
              <div>
                <p className="text-xs text-white/70">Reste à dépenser</p>
                <p className={`tabular font-bold ${leftCents < 0 ? 'text-brand-pink' : ''}`}>{formatCad(leftCents)}</p>
              </div>
            </div>
          </>
        )}
      </section>

      <OwedCard />

      <Section title="Dépenses par catégorie">
        <ExpenseDonut slices={summary.slices} totalCents={totals.expenseCents} categoryById={categoryById} />
      </Section>

      <Section
        title="Budgets"
        action={
          summary.budgets.length > 0 && (
            <button type="button" onClick={() => setEditingBudgets(true)} className="text-sm font-semibold text-brand-blue">
              Modifier
            </button>
          )
        }
      >
        <BudgetList rows={summary.budgets} onEdit={() => setEditingBudgets(true)} />
      </Section>

      <Section title="Mois précédent">
        {summary.hasPrevious ? (
          <MonthComparison
            comparison={summary.comparison}
            increases={summary.increases}
            previousMonth={summary.previousMonth}
            categoryById={categoryById}
          />
        ) : (
          <p className="rounded-3xl bg-card p-5 text-center text-muted">
            Aucune transaction en {formatMonthLabel(summary.previousMonth)} : rien à comparer.
          </p>
        )}
      </Section>

      <Section
        title="Transactions"
        action={
          <Link to="/transactions" className="text-sm font-semibold text-brand-blue">
            Voir tout
          </Link>
        }
      >
        {summary.loading ? (
          <p className="text-muted">Chargement…</p>
        ) : summary.transactions.length === 0 ? (
          <EmptyState onAdd={sheets.openQuick} />
        ) : (
          <TransactionList transactions={summary.transactions} onSelect={sheets.openEdit} limit={5} />
        )}
      </Section>

      <Fab onClick={sheets.openQuick} label="Ajout rapide" />
      {sheets.element}
      <Sheet open={editingBudgets} title="Budgets mensuels" onClose={() => setEditingBudgets(false)}>
        {editingBudgets && <BudgetEditor onDone={() => setEditingBudgets(false)} />}
      </Sheet>
    </>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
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
