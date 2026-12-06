import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonths } from '../../domain/dates';
import { formatMonthLabel } from '../../lib/format';

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-card p-1">
      <button type="button" aria-label="Mois précédent" onClick={() => onChange(addMonths(month, -1))} className="p-2">
        <ChevronLeft size={20} />
      </button>
      <span className="font-bold first-letter:uppercase">{formatMonthLabel(month)}</span>
      <button type="button" aria-label="Mois suivant" onClick={() => onChange(addMonths(month, 1))} className="p-2">
        <ChevronRight size={20} />
      </button>
    </div>
  );
}
