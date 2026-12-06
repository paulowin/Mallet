import { useState } from 'react';
import { addTransaction } from '../../data/repositories/transactions';
import { todayIso } from '../../domain/dates';
import { getAccount } from '../../domain/defaults';
import { amountFromInput } from '../../domain/money';
import type { AccountId, TxKind } from '../../domain/types';
import { useUser } from '../../hooks/AuthProvider';
import { useSharedData } from '../../hooks/DataProvider';
import { getLastAccount, setLastAccount } from '../../lib/prefs';
import { AccountPicker, AmountField, CategoryGrid, KindToggle } from './fields';

interface Props {
  onDone: () => void;
  onMoreOptions: () => void;
}

/**
 * Ajout rapide : taper le montant, toucher une catégorie, c'est enregistré
 * (aujourd'hui, sur le dernier compte utilisé).
 */
export function QuickAdd({ onDone, onMoreOptions }: Props) {
  const { uid } = useUser();
  const { categories, settings } = useSharedData();
  const [kind, setKind] = useState<TxKind>('expense');
  const [accountId, setAccountId] = useState<AccountId>(getLastAccount);
  const [amountRaw, setAmountRaw] = useState('');
  const [error, setError] = useState<string>();

  const account = getAccount(accountId);

  function pick(categoryId: string) {
    const amount = amountFromInput(amountRaw, account.currency, settings.xofPerCad);
    if (!amount) return setError("Tape d'abord un montant.");
    addTransaction(uid, { kind, ...amount, date: todayIso(), categoryId, accountId });
    setLastAccount(accountId);
    onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      <KindToggle value={kind} onChange={setKind} />
      <AmountField
        value={amountRaw}
        onChange={(v) => {
          setAmountRaw(v);
          setError(undefined);
        }}
        currency={account.currency}
        xofPerCad={settings.xofPerCad}
        kind={kind}
        autoFocus
      />
      <AccountPicker
        value={accountId}
        onChange={(a) => {
          if (getAccount(a).currency !== account.currency) setAmountRaw('');
          setAccountId(a);
        }}
      />
      {error && (
        <p role="alert" className="text-sm font-semibold text-expense">
          {error}
        </p>
      )}
      <p className="text-sm text-muted">Touche une catégorie pour enregistrer :</p>
      <CategoryGrid categories={categories.filter((c) => c.kind === kind && !c.archived)} onSelect={pick} />
      <button type="button" onClick={onMoreOptions} className="py-2 text-sm font-semibold text-brand-blue">
        Plus d'options (date, note…)
      </button>
    </div>
  );
}
