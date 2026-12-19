import { AI_CONSENT_VERSION } from '@/features/legal/config';
import type { KeyValueStore } from '@/features/journey/storage';

export const AI_CONSENT_KEY = 'maaya.ai-consent.v1';

export type AiConsent = { version: number; at: string };

/** Read the stored agreement. An agreement to an older text, or a damaged value, counts as no agreement. */
export function parseAiConsent(raw: string | null): AiConsent | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<AiConsent> | null;
    if (!data || typeof data !== 'object') return null;
    if (data.version !== AI_CONSENT_VERSION || typeof data.at !== 'string' || Number.isNaN(Date.parse(data.at))) return null;
    return { version: data.version, at: data.at };
  } catch { return null; }
}

// Storage can be missing or blocked. Without it the person is simply asked each visit.
export function loadAiConsent(store: KeyValueStore | undefined): AiConsent | null {
  try { return parseAiConsent(store?.getItem(AI_CONSENT_KEY) ?? null); } catch { return null; }
}

export function giveAiConsent(store: KeyValueStore | undefined, now: Date = new Date()): AiConsent {
  const consent: AiConsent = { version: AI_CONSENT_VERSION, at: now.toISOString() };
  try { store?.setItem(AI_CONSENT_KEY, JSON.stringify(consent)); } catch { /* asked again next visit */ }
  return consent;
}

export function withdrawAiConsent(store: KeyValueStore | undefined): void {
  try { store?.removeItem(AI_CONSENT_KEY); } catch { /* nothing to do */ }
}
