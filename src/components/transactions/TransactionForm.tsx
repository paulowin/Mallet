import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { addTransaction, deleteTransaction, updateTransaction } from '../../data/repositories/transactions';
import { isValidIsoDate, todayIso } from '../../domain/dates';
import { getAccount } from '../../domain/defaults';
import { amountFromInput, centsToInput } from '../../domain/money';
import type { AccountId, Transaction, TxKind } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { useSharedData } from '../../hooks/DataProvider';
import { getLastAccount, setLastAccount } from '../../lib/prefs';
import { AccountPicker, AmountField, CategoryGrid, KindToggle } from './fields';

interface Props {
  /** Transaction à modifier ; absente = ajout. */
  initial?: Transaction;
  onDone: () => void;
}

/** Formulaire complet : ajout ou modification d'une entrée ou d'une sortie. */
export function TransactionForm({ initial, onDone }: Props) {
  const { uid } = useUser();
  const { categories, settings } = useSharedData();

  const [kind, setKind] = useState<TxKind>(initial?.kind ?? 'expense');
  const [accountId, setAccountId] = useState<AccountId>(initial?.accountId ?? getLastAccount());
  const [amountRaw, setAmountRaw] = useState(() => {
    if (!initial) return '';
    return initial.originalAmountXof !== undefined ? String(initial.originalAmountXof) : centsToInput(initial.amountCents);
  });
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [categoryId, setCategoryId] = useState<string | undefined>(initial?.categoryId);
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState<string>();

  const account = getAccount(accountId);
  // Pour une transaction Wave existante, on reconvertit avec son taux d'origine.
  const rate = initial?.rateUsed && account.currency === 'XOF' ? initial.rateUsed : settings.xofPerCad;
  const visibleCategories = categories.filter((c) => c.kind === kind && !c.archived);

  function changeKind(k: TxKind) {
    setKind(k);
    if (categories.find((c) => c.id === categoryId)?.kind !== k) setCategoryId(undefined);
  }

  function changeAccount(a: AccountId) {
    if (getAccount(a).currency !== account.currency) setAmountRaw('');
    setAccountId(a);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const amount = amountFromInput(amountRaw, account.currency, rate);
    if (!amount) return setError(account.currency === 'XOF' ? 'Montant en FCFA invalide (nombre entier).' : 'Montant invalide.');
    if (!isValidIsoDate(date)) return setError('Date invalide.');
    if (!categoryId) return setError('Choisis une catégorie.');

    const input = { kind, ...amount, date, categoryId, accountId, note };
    if (initial) updateTransaction(uid, initial.id, input);
    else addTransaction(uid, input);
    setLastAccount(accountId);
    onDone();
  }

  function remove() {
    if (!initial) return;
    if (!window.confirm('Supprimer cette transaction ?')) return;
    deleteTransaction(uid, initial.id);
    onDone();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <KindToggle value={kind} onChange={changeKind} />
      <AccountPicker value={accountId} onChange={changeAccount} />
      <AmountField
        value={amountRaw}
        onChange={setAmountRaw}
        currency={account.currency}
        xofPerCad={rate}
        kind={kind}
        autoFocus={!initial}
      />
      <CategoryGrid categories={visibleCategories} selectedId={categoryId} onSelect={setCategoryId} />

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Date</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-2xl bg-field px-4 py-3 outline-none"
          required
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-muted">Note (facultatif)</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="Ex. : épicerie Maxi avec Awa"
          className="rounded-2xl bg-field px-4 py-3 outline-none"
        />
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-expense">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {initial && (
          <button
            type="button"
            onClick={remove}
            className="flex items-center gap-1 rounded-2xl bg-expense/10 px-4 py-3 font-semibold text-expense"
          >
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
