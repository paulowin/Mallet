import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Installe le mode hors ligne et propose de recharger quand une nouvelle version est en ligne. */
export function UpdateBanner() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, r) => setRegistration(r),
    onRegisterError: (e) => console.error('Mode hors ligne', e),
  });

  // Sur iPhone, l'app reste ouverte des jours : on cherche une mise à jour à chaque retour.
  useEffect(() => {
    if (!registration) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) registration.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [registration]);

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 mx-auto flex max-w-sm items-center gap-2 rounded-2xl bg-ink p-2 pl-4 text-sm text-card shadow-xl"
    >
      <span className="flex-1 font-semibold">Nouvelle version prête</span>
      <button type="button" onClick={() => setNeedRefresh(false)} className="px-2 py-2 opacity-70">
        Plus tard
      </button>
      <button type="button" onClick={() => void updateServiceWorker(true)} className="rounded-xl bg-card px-3 py-2 font-bold text-ink">
        Recharger
      </button>
    </div>
  );
}
