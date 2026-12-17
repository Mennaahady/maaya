import { describe, expect, it } from 'vitest';
import type { OfficeReport, OfficeId, WaitBand } from './offices';
import { summarizeOffices } from './summary';

const now = new Date('2026-12-15T12:00:00Z');
let n = 0;
const r = (officeId: OfficeId, visitDay: string, extra: Partial<OfficeReport> = {}): OfficeReport => ({
  id: `r${++n}`, officeId, visitDay, wait: 'under-30', extraPapers: false, outcome: 'done', note: null, ...extra,
});
const waits = (bands: WaitBand[]) => bands.map((wait) => r('abbasiya', '2026-12-14', { wait }));

describe('summarizeOffices', () => {
  it('groups by office, newest office first', () => {
    const out = summarizeOffices([r('abbasiya', '2026-12-14'), r('abbasiya', '2026-12-10'), r('heliopolis', '2026-12-15')], now);
    expect(out.map((o) => o.officeId)).toEqual(['heliopolis', 'abbasiya']);
    expect(out[1].latestDay).toBe('2026-12-14');
  });

  it('counts this week as the last 7 days', () => {
    const [o] = summarizeOffices([r('abbasiya', '2026-12-14'), r('abbasiya', '2026-12-10'), r('abbasiya', '2026-12-05')], now);
    expect(o.reports).toBe(3);
    expect(o.thisWeek).toBe(2);
  });

  it('usual wait is the most common band, the longer one on a tie', () => {
    expect(summarizeOffices(waits(['1-2h', '1-2h', 'under-30']), now)[0].usualWait).toBe('1-2h');
    expect(summarizeOffices(waits(['under-30', 'over-2h']), now)[0].usualWait).toBe('over-2h');
  });

  it('counts extra papers asked', () => {
    const [o] = summarizeOffices([r('abbasiya', '2026-12-14', { extraPapers: true }), r('abbasiya', '2026-12-13', { extraPapers: true }), r('abbasiya', '2026-12-12')], now);
    expect(o.extraAsked).toBe(2);
  });

  it('drops reports older than 14 days', () => {
    expect(summarizeOffices([r('abbasiya', '2026-11-30')], now)).toEqual([]);
    const [o] = summarizeOffices([r('abbasiya', '2026-11-30'), r('abbasiya', '2026-12-14')], now);
    expect(o.reports).toBe(1);
  });

  it('keeps today and the 13 days before, drops 14 days ago', () => {
    const [o] = summarizeOffices([r('abbasiya', '2026-12-02'), r('abbasiya', '2026-12-01')], now);
    expect(o.reports).toBe(1);
    expect(o.latestDay).toBe('2026-12-02');
  });

  it('keeps notes, newest first, without empty ones', () => {
    const a = r('abbasiya', '2026-12-10', { note: 'old' });
    const b = r('abbasiya', '2026-12-14', { note: 'new' });
    const c = r('abbasiya', '2026-12-12', { note: '  ' });
    const d = r('abbasiya', '2026-12-13');
    const [o] = summarizeOffices([a, b, c, d], now);
    expect(o.notes).toEqual([{ id: b.id, note: 'new', day: '2026-12-14' }, { id: a.id, note: 'old', day: '2026-12-10' }]);
  });

  it('uses the Cairo date, not the UTC date', () => {
    const late = new Date('2026-12-15T23:30:00Z'); // 16 Dec 01:30 in Cairo
    const [o] = summarizeOffices([r('abbasiya', '2026-12-16')], late);
    expect(o.thisWeek).toBe(1);
  });

  it('uses Cairo summer time', () => {
    const summer = new Date('2026-07-01T21:30:00Z'); // 2 Jul 00:30 in Cairo at UTC+3
    const [o] = summarizeOffices([r('abbasiya', '2026-07-02'), r('abbasiya', '2026-06-26'), r('abbasiya', '2026-06-25')], summer);
    expect(o.reports).toBe(3);
    expect(o.thisWeek).toBe(2); // 26 Jun is the first day of the week, 25 Jun is not
  });
});
