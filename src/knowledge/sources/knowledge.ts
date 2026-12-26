import type { Audience } from '@/features/audience/audience';
import type { Localized, Procedure, Source } from '@/knowledge/procedures/types';
import { isTrustedUrl } from './allowlist';

/** One claim the agent may use. Every passage names the source it comes from. */
export type Passage = {
  id: string;
  procedureId: string;
  sourceId: string;
  kind: 'step' | 'fee' | 'not-established';
  text: Localized;
  audiences: Audience[];
};

export type KnowledgeSource = Pick<Source, 'id' | 'title' | 'publisher' | 'url' | 'publishedDate' | 'checkedAt' | 'reviewBy'>;

export type Knowledge = {
  passages: Passage[];
  sources: Record<string, KnowledgeSource>;
  /** What was left out and why, so a gap is visible rather than silent. */
  skipped: { sourceId: string; reason: 'stale' | 'untrusted-host' }[];
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Build what the agent may know from the reviewed catalog. It fails closed like evaluate(): a source
 * past its review-by day, or on a host that is not on the trusted list, adds nothing.
 */
export function buildKnowledge(catalog: Procedure[], now: Date = new Date(), money?: (amount: number, language: 'en' | 'ar') => string): Knowledge {
  const today = isoDay(now);
  const knowledge: Knowledge = { passages: [], sources: {}, skipped: [] };
  const fmt = money ?? ((amount: number) => `${amount} EGP`);

  for (const procedure of catalog) {
    const usable = new Set<string>();
    for (const source of procedure.sources) {
      if (!isTrustedUrl(source.url)) { knowledge.skipped.push({ sourceId: source.id, reason: 'untrusted-host' }); continue; }
      if (source.reviewBy < today) { knowledge.skipped.push({ sourceId: source.id, reason: 'stale' }); continue; }
      usable.add(source.id);
      knowledge.sources[source.id] = { id: source.id, title: source.title, publisher: source.publisher, url: source.url, publishedDate: source.publishedDate, checkedAt: source.checkedAt, reviewBy: source.reviewBy };
    }

    for (const step of procedure.steps) {
      // A locked step of a preview has no text, and must not become a passage.
      if (!step.locked && usable.has(step.sourceId)) knowledge.passages.push({ id: `${procedure.id}:${step.id}`, procedureId: procedure.id, sourceId: step.sourceId, kind: 'step', text: step.text, audiences: procedure.audiences });
    }
    for (const fee of procedure.fees) {
      if (!usable.has(fee.sourceId)) continue;
      knowledge.passages.push({
        id: `${procedure.id}:fee:${fee.id}`, procedureId: procedure.id, sourceId: fee.sourceId, kind: 'fee', audiences: procedure.audiences,
        text: { en: `${fee.label.en}: ${fmt(fee.amountEgp, 'en')}${fee.unit ? ` (${fee.unit.en})` : ''}`, ar: `${fee.label.ar}: ${fmt(fee.amountEgp, 'ar')}${fee.unit ? ` (${fee.unit.ar})` : ''}` },
      });
    }
    // What the source does not establish is knowledge too: it lets the agent say "not established" instead of guessing.
    const first = procedure.sources.find(source => usable.has(source.id));
    if (first && procedure.notEstablished.length > 0) {
      knowledge.passages.push({
        id: `${procedure.id}:not-established`, procedureId: procedure.id, sourceId: first.id, kind: 'not-established', audiences: procedure.audiences,
        text: { en: `Not established: ${procedure.notEstablished.map(item => item.en).join('; ')}.`, ar: `مش محدد: ${procedure.notEstablished.map(item => item.ar).join('، ')}.` },
      });
    }
  }
  return knowledge;
}
