import { ChevronRight, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { signOut } from '../data/auth';
import { useUser } from '../hooks/AuthProvider';
import { isIPhone, isStandalone } from '../lib/device';

/** Menu « Plus » : dépenses fixes, import CSV, paramètres et compte. */
export function More() {
  const user = useUser();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Plus</h1>
      <ul className="flex flex-col gap-2">
        <li>
          <Link to="/plus/depenses-fixes" className="flex items-center gap-3 rounded-2xl bg-card p-4 font-semibold">
            <span aria-hidden>📌</span>
            <span className="flex-1">Dépenses fixes</span>
            <ChevronRight size={18} className="text-muted" />
          </Link>
        </li>
        <li>
          <Link to="/plus/import" className="flex items-center gap-3 rounded-2xl bg-card p-4 font-semibold">
            <span aria-hidden>📥</span>
            <span className="flex-1">Importer un relevé Desjardins</span>
            <ChevronRight size={18} className="text-muted" />
          </Link>
        </li>
        <li className="rounded-2xl bg-card p-4 text-muted">⚙️ Paramètres et sauvegarde · bientôt</li>
      </ul>
      {isIPhone() && !isStandalone() && (
        <div className="mt-8 rounded-2xl bg-card p-4">
          <p className="font-semibold">📲 Installer Mallet</p>
          <p className="mt-1 text-sm text-muted">
            Dans Safari, touche Partager, puis « Sur l'écran d'accueil ». Mallet s'ouvrira comme une vraie app.
          </p>
        </div>
      )}
      <div className="mt-8 rounded-2xl bg-card p-4">
        <p className="text-sm text-muted">Connecté en tant que</p>
        <p className="font-semibold">{user.email}</p>
        <button type="button" onClick={() => void signOut()} className="mt-3 flex items-center gap-2 font-semibold text-expense">
          <LogOut size={18} /> Se déconnecter
        </button>
      </div>
    </>
  );
}
