import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CURRENT_MINUTES, currentQueue, MIN_PEOPLE, minutesAgo, type CurrentRow } from './queue';

const row = (wait: CurrentRow['wait'], people: number, extra: Partial<CurrentRow> = {}): CurrentRow => ({ officeId: 'heliopolis', wait, people, officePeople: 2, latestAt: '2026-12-17T21:50:00Z', validUntil: '2026-12-17T22:30:00Z', ...extra });

describe('what is shown as happening now', () => {
  it('is nothing with no rows, another office, or fewer than 2 people', () => {
    const now = new Date('2026-12-17T21:55:00Z');
    expect(currentQueue([], 'heliopolis', now)).toBeNull();
    expect(currentQueue([row('30-60', 2)], 'qubba', now)).toBeNull();
    expect(currentQueue([row('30-60', 1, { officePeople: 1 })], 'heliopolis', now)).toBeNull();
  });

  it('gives the spread and says when people disagree, in order of the wait', () => {
    const shown = currentQueue([row('over-2h', 1), row('under-30', 1)], 'heliopolis', new Date('2026-12-17T21:55:00Z'))!;
    expect(shown.people).toBe(2);
    expect(shown.bands).toEqual([{ wait: 'under-30', people: 1 }, { wait: 'over-2h', people: 1 }]);
    expect(shown.disagree).toBe(true);
    expect(currentQueue([row('30-60', 2)], 'heliopolis', new Date('2026-12-17T21:55:00Z'))!.disagree).toBe(false);
  });

  it('expires by the clock even if nothing new is fetched, across Cairo midnight', () => {
    // 23:50 in Cairo, still current at 00:10 and gone at 00:30.
    expect(currentQueue([row('30-60', 2)], 'heliopolis', new Date('2026-12-17T22:10:00Z'))).not.toBeNull();
    expect(currentQueue([row('30-60', 2)], 'heliopolis', new Date('2026-12-17T22:30:00Z'))).toBeNull();
    expect(minutesAgo('2026-12-17T21:50:00Z', new Date('2026-12-17T22:10:30Z'))).toBe(20);
  });

  it('uses the same limits as the database', () => {
    const sql = readFileSync(join(process.cwd(), 'supabase', 'migrations', '20261221000000_office_queue_now.sql'), 'utf8');
    expect(sql).toContain(`interval '${CURRENT_MINUTES} minutes'`);
    expect(sql).toContain(`having count(*) >= ${MIN_PEOPLE}`);
  });
});
