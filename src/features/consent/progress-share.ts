/**
 * A separate yes for one thing: whether the steps a person has ticked go with a question to the AI. Saving on the
 * device and agreeing to use the AI do not include it.
 */
import type { KeyValueStore } from '@/features/journey/storage';

export const PROGRESS_SHARE_KEY = 'maaya.ai-progress.v1';

export const loadProgressShare = (store: KeyValueStore | undefined): boolean => {
  try { return store?.getItem(PROGRESS_SHARE_KEY) === 'yes'; } catch { return false; }
};

export function saveProgressShare(store: KeyValueStore | undefined, on: boolean): void {
  try {
    if (on) store?.setItem(PROGRESS_SHARE_KEY, 'yes');
    else store?.removeItem(PROGRESS_SHARE_KEY);
  } catch { /* stays as it was for this visit */ }
}
