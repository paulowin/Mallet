import { LogOut } from 'lucide-react';
import { signOut } from '../data/auth';
import { useUser } from '../hooks/AuthProvider';

/** Menu « Plus » : heures, import CSV, paramètres (étapes suivantes) et compte. */
export function More() {
  const user = useUser();
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Plus</h1>
      <ul className="flex flex-col gap-2 text-muted">
        <li className="rounded-2xl bg-card p-4">⏱️ Heures de travail · bientôt</li>
        <li className="rounded-2xl bg-card p-4">📥 Import CSV Desjardins · bientôt</li>
        <li className="rounded-2xl bg-card p-4">⚙️ Paramètres et sauvegarde · bientôt</li>
      </ul>
      <div className="mt-8 rounded-2xl bg-card p-4">
        <p className="text-sm text-muted">Connecté en tant que</p>
        <p className="font-semibold">{user.email}</p>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-3 flex items-center gap-2 font-semibold text-expense"
        >
          <LogOut size={18} /> Se déconnecter
        </button>
      </div>
    </>
  );
}
