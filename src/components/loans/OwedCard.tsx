import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLoans } from '../../hooks/useLoans';
import { formatCad } from '../../lib/format';

/** Rappel de l'argent prêté, sur l'accueil. */
export function OwedCard() {
  const { owedCents, balances, cap, loading } = useLoans();
  const count = balances.filter((b) => b.dueCents > 0).length;
  if (loading) return null;

  return (
    <Link to="/prets" className="mt-2 flex items-center gap-3 rounded-3xl bg-brand-pink p-4 text-[#242424]">
      <span className="text-2xl" aria-hidden>
        🤝
      </span>
      <span className="flex-1">
        <span className="block text-sm">On me doit</span>
        <span className="tabular block text-xl font-extrabold">{formatCad(owedCents)}</span>
      </span>
      <span className="text-right text-sm font-semibold">
        {cap.exceeded ? 'Plafond dépassé' : count === 0 ? 'Aucun prêt en cours' : `${count} personne${count > 1 ? 's' : ''}`}
      </span>
      <ChevronRight size={18} aria-hidden />
    </Link>
  );
}
