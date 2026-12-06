import { CloudOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { onWriteError } from '../../data/repositories/common';

/** Bandeau « hors ligne » et messages d'erreur d'écriture. */
export function StatusBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    const stop = onWriteError(setError);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
      stop();
    };
  }, []);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(undefined), 5000);
    return () => clearTimeout(t);
  }, [error]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-50 flex flex-col items-center gap-2 p-2">
      {!online && (
        <p className="flex items-center gap-2 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-card shadow">
          <CloudOff size={14} /> Hors ligne : tes changements seront synchronisés plus tard
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-full bg-expense px-3 py-1.5 text-xs font-semibold text-white shadow">
          {error}
        </p>
      )}
    </div>
  );
}
