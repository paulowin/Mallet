import { useCallback, useState } from 'react';
import type { Transaction } from '../../domain/types';
import { Sheet } from '../ui/Sheet';
import { QuickAdd } from './QuickAdd';
import { TransactionForm } from './TransactionForm';

type Mode = { type: 'closed' } | { type: 'quick' } | { type: 'new' } | { type: 'edit'; tx: Transaction };

/** Gère les panneaux d'ajout rapide, d'ajout complet et de modification. */
export function useTransactionSheets() {
  const [mode, setMode] = useState<Mode>({ type: 'closed' });
  const close = useCallback(() => setMode({ type: 'closed' }), []);

  const element = (
    <>
      <Sheet open={mode.type === 'quick'} title="Ajout rapide" onClose={close}>
        <QuickAdd onDone={close} onMoreOptions={() => setMode({ type: 'new' })} />
      </Sheet>
      <Sheet open={mode.type === 'new'} title="Nouvelle transaction" onClose={close}>
        <TransactionForm onDone={close} />
      </Sheet>
      <Sheet open={mode.type === 'edit'} title="Modifier la transaction" onClose={close}>
        {mode.type === 'edit' && <TransactionForm key={mode.tx.id} initial={mode.tx} onDone={close} />}
      </Sheet>
    </>
  );

  return {
    openQuick: () => setMode({ type: 'quick' }),
    openNew: () => setMode({ type: 'new' }),
    openEdit: (tx: Transaction) => setMode({ type: 'edit', tx }),
    element,
  };
}
