import { Plus } from 'lucide-react';

/** Bouton « + » flottant, au-dessus de la barre d'onglets. */
export function Fab({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-30 flex h-14 w-14 items-center justify-center rounded-full bg-brand-red text-white shadow-lg shadow-brand-red/30 active:scale-95"
    >
      <Plus size={28} strokeWidth={2.5} />
    </button>
  );
}
