// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Reads the migration as text: it checks the rules are written down, since no database runs here. */
const sql = readFileSync(join(process.cwd(), 'supabase', 'migrations', '20261217000000_office_reports.sql'), 'utf8').replace(/\s+/g, ' ');
const CAIRO_TODAY = "(now() at time zone 'Africa/Cairo')::date";

describe('office_reports migration', () => {
  it('creates the table with the checks on offices, bands, outcomes, note and the one-report-a-day key', () => {
    expect(sql).toContain('create table public.office_reports');
    for (const id of ['abbasiya', 'heliopolis', 'bouth', 'qubba', 'rod-el-farag', 'may-15', 'amireya', 'dar-el-salam', 'madinaty', 'new-cairo', 'city-stars', 'maxim-mall']) expect(sql).toContain(`'${id}'`);
    for (const band of ['under-30', '30-60', '1-2h', 'over-2h']) expect(sql).toContain(`'${band}'`);
    for (const outcome of ['done', 'partly', 'sent-away']) expect(sql).toContain(`'${outcome}'`);
    expect(sql).toContain('char_length(note) <= 200');
    expect(sql).toContain('not public.contains_personal_details(note)');
    expect(sql).toContain('unique (account_id, office_id, visit_day)');
    expect(sql).toContain('account_id uuid not null default auth.uid() references auth.users (id) on delete cascade');
  });

  it('limits the visit day to today and 6 days back in Cairo time, in a trigger because a check must be immutable', () => {
    expect(sql).toContain(`new.visit_day not between ${CAIRO_TODAY} - 6 and ${CAIRO_TODAY}`);
    expect(sql).toContain('before insert on public.office_reports');
    expect(sql).toContain("errcode = '22008'");
    expect(sql).toContain("errcode = '23505'");
    expect(sql).toContain('set search_path = public');
    expect(sql).not.toContain('current_date');
  });

  it('lets a person insert only as themselves, holds any note, and lets only moderators change note_status', () => {
    expect(sql).toContain('alter table public.office_reports enable row level security');
    expect(sql).toMatch(/for insert to authenticated with check \(account_id = auth\.uid\(\)/);
    expect(sql).toContain("new.note_status := 'held'");
    expect(sql).toContain('new.note_status := null');
    expect(sql).toContain('public.is_moderator()');
    expect(sql).toMatch(/for update to authenticated using \(public\.is_moderator\(\)\) with check \(public\.is_moderator\(\)\)/);
    expect(sql).toContain('grant update (note_status) on public.office_reports to authenticated');
  });

  it('shows the public view only offices 2 different accounts reported in the last 14 days, and only published notes', () => {
    expect(sql).toContain('create view public.office_reports_public');
    expect(sql).toContain(`visit_day >= ${CAIRO_TODAY} - 13`);
    expect(sql).toContain('count(distinct o.account_id)');
    expect(sql).toContain('join public.eligible_accounts e on e.id = o.account_id');
    expect(sql).toContain('>= 2');
    expect(sql).toContain("case when r.note_status = 'published' and (select count(distinct x.reporter_id)");
    expect(sql).toContain("x.target_type = 'office-note'");
    expect(sql).toContain('grant select on public.office_reports_public to anon, authenticated');
  });

  it('accepts office-note in the reports target_type check', () => {
    expect(sql).toContain('alter table public.reports drop constraint reports_target_type_check');
    expect(sql).toContain("check (target_type in ('story', 'place', 'ai-answer', 'listing', 'office-note'))");
  });
});
