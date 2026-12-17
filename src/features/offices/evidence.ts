/**
 * The worksheet a person fills in for the facts no source states yet (hours, which services, exact place), and the
 * checks a filled file must pass before any of it could be shown. Checking a file publishes nothing.
 */
import { OFFICES } from '@/features/office-reports/offices';
import type { Procedure } from '@/knowledge/procedures/types';
import { officeFacts, PILOT_SERVICES } from './office-facts';

export const EVIDENCE_COLUMNS = ['officeId', 'serviceId', 'field', 'claim', 'evidence', 'observedOn', 'checkedOn', 'reviewBy', 'reviewer', 'status'] as const;
/** `official`: an authority page. `researched`: a named person checked. `awaiting`: nothing to show yet. */
export const EVIDENCE_STATUSES = ['official', 'researched', 'awaiting'] as const;
export type EvidenceRow = Record<(typeof EVIDENCE_COLUMNS)[number], string>;

/** Asked for each office once, not per service. */
const OFFICE_FIELDS = ['exact-location', 'hours', 'phone'] as const;
const OFFICE_WIDE = 'office';
const FIELDS: readonly string[] = ['service-offered', 'documents', ...OFFICE_FIELDS];

export function worksheetRows(find: (id: string) => Procedure | null, now: Date = new Date()): EvidenceRow[] {
  const blank = (officeId: string, serviceId: string, field: string): EvidenceRow => ({ officeId, serviceId, field, claim: '', evidence: '', observedOn: '', checkedOn: '', reviewBy: '', reviewer: '', status: 'awaiting' });
  return OFFICES.flatMap(office => {
    const facts = officeFacts(office.id, find, now);
    const services = PILOT_SERVICES.flatMap(serviceId => {
      const known = facts.services.find(item => item.id === serviceId)?.fact;
      const offered: EvidenceRow = known?.status === 'official'
        ? { ...blank(office.id, serviceId, 'service-offered'), claim: 'yes', evidence: known.url, checkedOn: known.checkedAt, reviewBy: known.reviewBy, status: 'official' }
        : blank(office.id, serviceId, 'service-offered');
      return [offered, blank(office.id, serviceId, 'documents')];
    });
    const wide = OFFICE_FIELDS.map(field => (field === 'hours' && facts.hours?.status === 'official'
      ? { ...blank(office.id, OFFICE_WIDE, field), claim: facts.hours.text.en, evidence: facts.hours.url, checkedOn: facts.hours.checkedAt, reviewBy: facts.hours.reviewBy, status: 'official' }
      : blank(office.id, OFFICE_WIDE, field)));
    return [...services, ...wide];
  });
}

const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** Made-up values from tests and samples must never pass as evidence. */
const FIXTURE = /\b(test|fixture|sample|dummy|synthetic|fake|lorem)\b|example\.(com|org|net)|\.test\b|localhost/i;

/** Problems that block a file. An empty list means it could be published. */
export function validateEvidence(rows: EvidenceRow[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    const where = `row ${index + 2} (${row.officeId}, ${row.serviceId}, ${row.field})`;
    const fail = (why: string) => problems.push(`${where}: ${why}`);
    if (!OFFICES.some(office => office.id === row.officeId)) fail('unknown office');
    if (row.serviceId !== OFFICE_WIDE && !(PILOT_SERVICES as readonly string[]).includes(row.serviceId)) fail('unknown service');
    if (!FIELDS.includes(row.field)) fail('unknown field');
    const key = `${row.officeId}|${row.serviceId}|${row.field}`;
    if (seen.has(key)) fail('the same fact is listed twice');
    seen.add(key);
    if (!(EVIDENCE_STATUSES as readonly string[]).includes(row.status)) return fail('unknown status');
    if (row.status === 'awaiting') {
      if (row.claim) fail('a claim with nothing to support it must be left blank');
      return;
    }
    if (!row.claim) fail('no claim');
    if (!/^https:\/\/|^staff:\S+/.test(row.evidence)) fail('evidence must be a secure link or a staff reference such as staff:call-2026-12-18-01');
    if (FIXTURE.test(`${row.evidence} ${row.reviewer} ${row.claim}`)) fail('looks like test data');
    if (!DAY.test(row.checkedOn) || !DAY.test(row.reviewBy)) fail('checkedOn and reviewBy must be dates, YYYY-MM-DD');
    else if (row.reviewBy < row.checkedOn) fail('reviewBy is before checkedOn');
    if (row.observedOn && !DAY.test(row.observedOn)) fail('observedOn must be a date, YYYY-MM-DD');
    if (row.status === 'researched' && !row.reviewer) fail('a researched fact needs a named reviewer');
  });
  return problems;
}

const cell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

export function worksheetCsv(rows: EvidenceRow[]): string {
  return [EVIDENCE_COLUMNS.join(','), ...rows.map(row => EVIDENCE_COLUMNS.map(column => cell(row[column])).join(','))].join('\n') + '\n';
}

/** Reads a saved worksheet back, quoted cells and all. Unknown columns are ignored, missing ones are blank. */
export function parseWorksheet(text: string): EvidenceRow[] {
  const table: string[][] = [[]];
  let value = '';
  let quoted = false;
  const source = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') value += char;
      else if (source[i + 1] === '"') { value += '"'; i += 1; }
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') { table.at(-1)!.push(value); value = ''; }
    else if (char === '\n') { table.at(-1)!.push(value); value = ''; table.push([]); }
    else value += char;
  }
  if (value || table.at(-1)!.length) table.at(-1)!.push(value);
  const [head, ...body] = table.filter(line => line.length > 0);
  return body.map(line => Object.fromEntries(EVIDENCE_COLUMNS.map(column => [column, line[head.indexOf(column)] ?? ''])) as EvidenceRow);
}
