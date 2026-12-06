import { Ellipsis, HandCoins, House, ListOrdered, PiggyBank, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const TABS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Accueil', icon: House },
  { to: '/transactions', label: 'Transactions', icon: ListOrdered },
  { to: '/prets', label: 'Prêts', icon: HandCoins },
  { to: '/objectifs', label: 'Objectifs', icon: PiggyBank },
  { to: '/plus', label: 'Plus', icon: Ellipsis },
];

export function TabBar() {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${isActive ? 'text-ink' : 'text-muted'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
