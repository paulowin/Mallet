/** Vrai quand l'app est lancée depuis l'écran d'accueil (mode PWA). */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIPhone(): boolean {
  return /iPhone|iPod/.test(navigator.userAgent);
}
