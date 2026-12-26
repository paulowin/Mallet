import { CircleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { todayIso } from '../../domain/dates';
import { formatDuration } from '../../domain/hours';
import { useHours } from '../../hooks/useHours';

/** Sur l'accueil : visible seulement à partir de 20 h hors campus cette semaine. */
export function HoursAlert() {
  const { week } = useHours(todayIso());
  if (week.status !== 'warning' && week.status !== 'over') return null;
  const over = week.status === 'over';
  return (
    <Link
      to="/plus/heures"
      role="alert"
      className={`mt-3 flex gap-2 rounded-2xl p-3 text-sm ${over ? 'bg-expense/10 text-expense' : 'bg-brand-yellow/25'}`}
    >
      <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
      <span>
        <span className="font-bold">{over ? 'Limite de 24 h dépassée : ' : 'Limite de 24 h proche : '}</span>
        {formatDuration(week.offCampusMinutes)} hors campus cette semaine
        {over ? '.' : `, il te reste ${formatDuration(week.remainingMinutes)}.`}
      </span>
    </Link>
  );
}
