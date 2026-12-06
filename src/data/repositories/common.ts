/**
 * Les écritures ne sont jamais attendues par l'interface : hors ligne, la promesse
 * Firestore ne se résout qu'au retour du réseau. Le cache local met l'écran à jour
 * immédiatement ; on ne fait que signaler les erreurs (ex. règle de sécurité refusée).
 */
type ErrorListener = (message: string) => void;
const listeners = new Set<ErrorListener>();

export function onWriteError(listener: ErrorListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function fireAndForget(p: Promise<unknown>, what: string): void {
  p.catch((e: unknown) => {
    console.error(`Échec : ${what}`, e);
    listeners.forEach((l) => l(`Échec : ${what}`));
  });
}

export interface LiveResult<T> {
  data: T;
  /** Vrai tant que des écritures locales attendent la synchronisation. */
  pending: boolean;
}
