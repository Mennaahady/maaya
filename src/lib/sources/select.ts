import type { Passage } from './knowledge';

const PRICE = /\b(?:fees?|costs?|price|pay|payment|much|bekam|bkam|kam)\b|رسوم|تكلف|بكام|هدفع|ادفع|فلوس|كام جنيه/i;

/** Input is already audience-filtered and ordered by service rank, then catalog order. */
export function selectPassages(fitting: Passage[], limit: number, question = ''): Passage[] {
  if (fitting.length <= limit) return fitting;
  const groups = new Map<string, Passage[]>();
  for (const passage of fitting) {
    const group = groups.get(passage.procedureId) ?? [];
    group.push(passage);
    groups.set(passage.procedureId, group);
  }

  // Keep qualifications in context and avoid cutting off fees appended after long step lists.
  const price = PRICE.test(question.replace(/[ً-ٰـ]/g, '').replace(/[أإآ]/g, 'ا'));
  const priority = (p: Passage) => price && p.kind === 'fee' ? 0 : p.kind === 'not-established' ? 1 : 2;
  const queues = [...groups.values()].map(group => group.sort((a, b) => priority(a) - priority(b)));
  const selected = new Set<Passage>();
  for (let round = 0; selected.size < limit; round++) {
    let added = false;
    for (const queue of queues) {
      if (queue[round]) {
        selected.add(queue[round]);
        added = true;
      }
      if (selected.size === limit) break;
    }
    if (!added) break;
  }
  // Present each service together, with steps in their original order.
  return fitting.filter(p => selected.has(p)).slice(0, limit);
}
