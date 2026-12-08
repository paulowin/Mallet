import { ACCOUNTS } from '../../domain/defaults';
import { amountFromInput } from '../../domain/money';
import type { AccountId, Category, Currency, TxKind } from '../../domain/types';
import { formatCad } from '../../lib/format';
import { CategoryIcon } from '../ui/CategoryIcon';
import { Segmented } from '../ui/Segmented';

export const KIND_OPTIONS = [
  { value: 'expense', label: 'Sortie' },
  { value: 'income', label: 'Entrée' },
] as const satisfies readonly { value: TxKind; label: string }[];

export function KindToggle({ value, onChange }: { value: TxKind; onChange: (k: TxKind) => void }) {
  return <Segmented label="Type" value={value} options={KIND_OPTIONS} onChange={onChange} />;
}

interface AmountFieldProps {
  value: string;
  onChange: (v: string) => void;
  currency: Currency;
  xofPerCad: number;
  kind: TxKind;
  autoFocus?: boolean;
}

/** Grand champ de montant ; en FCFA il affiche l'équivalent approximatif en CAD. */
export function AmountField({ value, onChange, currency, xofPerCad, kind, autoFocus }: AmountFieldProps) {
  const parsed = value ? amountFromInput(value, currency, xofPerCad) : null;
  return (
    <div className="rounded-2xl bg-field px-4 py-3">
      <label className="flex items-baseline gap-2">
        <span className="sr-only">Montant</span>
        <input
          inputMode={currency === 'XOF' ? 'numeric' : 'decimal'}
          autoFocus={autoFocus}
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`tabular w-full min-w-0 bg-transparent text-4xl font-extrabold outline-none ${
            kind === 'income' ? 'text-income' : ''
          }`}
          style={{ fontSize: '2.25rem' }}
        />
        <span className="text-xl font-bold text-muted">{currency === 'XOF' ? 'FCFA' : '$'}</span>
      </label>
      {currency === 'XOF' && (
        <p className="mt-1 text-sm text-muted">
          {parsed ? `≈ ${formatCad(parsed.amountCents)}` : 'Saisie en FCFA'} · taux {xofPerCad} FCFA = 1 $
        </p>
      )}
    </div>
  );
}

export function AccountPicker({ value, onChange }: { value: AccountId; onChange: (a: AccountId) => void }) {
  return (
    <div role="radiogroup" aria-label="Compte" className="flex gap-2 overflow-x-auto pb-1">
      {ACCOUNTS.map((a) => (
        <button
          key={a.id}
          type="button"
          role="radio"
          aria-checked={value === a.id}
          onClick={() => onChange(a.id)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
            value === a.id ? 'border-ink bg-ink text-card' : 'border-line text-muted'
          }`}
        >
          {a.icon} {a.name}
        </button>
      ))}
    </div>
  );
}

interface CategoryGridProps {
  categories: Category[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

export function CategoryGrid({ categories, selectedId, onSelect }: CategoryGridProps) {
  if (categories.length === 0) {
    return <p className="py-4 text-center text-sm text-muted">Chargement des catégories…</p>;
  }
  return (
    <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Catégorie">
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={selectedId === c.id}
          aria-label={c.name}
          onClick={() => onSelect(c.id)}
          className={`flex flex-col items-center gap-1 rounded-2xl p-2 text-center transition active:scale-95 ${
            selectedId === c.id ? 'bg-field ring-2 ring-ink' : ''
          }`}
        >
          <CategoryIcon category={c} />
          <span className="line-clamp-2 text-[11px] leading-tight font-medium">{c.name}</span>
        </button>
      ))}
    </div>
  );
}
