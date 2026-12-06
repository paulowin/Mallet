import { onSnapshot } from 'firebase/firestore';
import { DEFAULT_SETTINGS } from '../../domain/defaults';
import type { Settings } from '../../domain/types';
import { settingsDoc } from '../paths';

export function subscribeSettings(uid: string, cb: (s: Settings) => void, onError: (e: Error) => void): () => void {
  return onSnapshot(
    settingsDoc(uid),
    (snap) => cb({ ...DEFAULT_SETTINGS, ...(snap.data() as Partial<Settings> | undefined) }),
    onError,
  );
}
