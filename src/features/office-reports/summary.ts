import { OFFICES, type OfficeId, type OfficeReport, type OfficeSummary, type WaitBand } from './offices';

export const WAIT_ORDER: WaitBand[] = ['under-30', '30-60', '1-2h', 'over-2h'];
const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
const WINDOW_DAYS = 13; // today and the 13 days before = 14 days
const WEEK_DAYS = 7;

/** Today in Cairo as YYYY-MM-DD. */
export function cairoDay(now: Date): string {
  return CAIRO_DAY.format(now);
}

/** The day `days` before `day`, as YYYY-MM-DD. */
export function daysBefore(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** One summary per office with reports in the last 14 days, the office with the newest visit first. */
export function summarizeOffices(reports: OfficeReport[], now: Date): OfficeSummary[] {
  const today = cairoDay(now);
  const windowStart = daysBefore(today, WINDOW_DAYS);
  const weekStart = daysBefore(today, WEEK_DAYS - 1);

  const byOffice = new Map<OfficeId, OfficeReport[]>();
  for (const r of reports) {
    if (r.visitDay < windowStart) continue;
    const list = byOffice.get(r.officeId);
    if (list) list.push(r);
    else byOffice.set(r.officeId, [r]);
  }

  const summaries: OfficeSummary[] = [];
  for (const [officeId, list] of byOffice) {
    const counts = new Map<WaitBand, number>();
    for (const r of list) counts.set(r.wait, (counts.get(r.wait) ?? 0) + 1);
    let usualWait: WaitBand = 'under-30';
    let best = 0;
    for (const band of WAIT_ORDER) {
      const c = counts.get(band) ?? 0;
      if (c > 0 && c >= best) {
        best = c;
        usualWait = band;
      }
    }
    const notes = list
      .filter((r) => r.note !== null && r.note.trim() !== '')
      .sort((a, b) => (a.visitDay < b.visitDay ? 1 : a.visitDay > b.visitDay ? -1 : 0))
      .map((r) => ({ id: r.id, note: r.note!.trim(), day: r.visitDay }));
    summaries.push({
      officeId,
      reports: list.length,
      thisWeek: list.filter((r) => r.visitDay >= weekStart).length,
      usualWait,
      extraAsked: list.filter((r) => r.extraPapers).length,
      latestDay: list.reduce((m, r) => (r.visitDay > m ? r.visitDay : m), ''),
      firstDay: list.reduce((m, r) => (r.visitDay < m ? r.visitDay : m), list[0].visitDay),
      notes,
    });
  }

  const rank = (id: OfficeId) => OFFICES.findIndex((o) => o.id === id);
  return summaries.sort((a, b) => (a.latestDay < b.latestDay ? 1 : a.latestDay > b.latestDay ? -1 : rank(a.officeId) - rank(b.officeId)));
}
