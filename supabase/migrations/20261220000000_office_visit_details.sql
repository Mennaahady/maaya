-- Office visits: which service the visit was for, what kind of extra paper was asked for, and taking a report back.
--
-- Forward only and safe for installed apps: both new columns are optional, older rows keep them empty, and the public
-- view keeps its columns and gains one at the end. A visit with no service is never counted under any service.
--
-- A service or a paper category is shown only when 2 different established accounts said the same thing, so one
-- person cannot be picked out by narrowing to a small group.

alter table public.office_reports
  add column service_id text check (service_id is null or service_id in ('passport-new', 'residence-apply', 'tourist-stay-extension')),
  add column paper_kinds text[] check (
    paper_kinds is null or (
      extra_papers and cardinality(paper_kinds) between 1 and 6
      and paper_kinds <@ array['photos', 'id-copy', 'proof-of-address', 'employer-or-school-letter', 'family-certificate', 'other']));

-- A person may take back their own report. It leaves every total at once, and they may send a corrected one.
create policy office_reports_own_delete on public.office_reports for delete to authenticated using (account_id = auth.uid());
grant delete on public.office_reports to authenticated;

-- What counts anywhere: recent, from established accounts that are not banned.
create view public.office_reports_counted as
select r.* from public.office_reports r
join public.eligible_accounts e on e.id = r.account_id
where r.visit_day >= (now() at time zone 'Africa/Cairo')::date - 13
  and not exists (select 1 from public.banned_accounts b where b.account_id = r.account_id);
revoke all on public.office_reports_counted from public, anon, authenticated;

create or replace view public.office_reports_public as
select r.id, r.office_id, r.visit_day, r.wait, r.extra_papers, r.outcome,
       case when r.note_status = 'published'
                 and (select count(distinct x.reporter_id) from public.reports x join public.eligible_accounts e on e.id = x.reporter_id
                      where x.target_type = 'office-note' and x.target_id = r.id::text and x.resolved_at is null) < 3
            then r.note end as note,
       case when pair.reporters >= 2 then r.service_id end as service_id
from public.office_reports r
join (select office_id, count(distinct account_id) as reporters from public.office_reports_counted group by office_id) busy
  on busy.office_id = r.office_id and busy.reporters >= 2
left join (select office_id, service_id, count(distinct account_id) as reporters from public.office_reports_counted where service_id is not null group by office_id, service_id) pair
  on pair.office_id = r.office_id and pair.service_id = r.service_id
where r.visit_day >= (now() at time zone 'Africa/Cairo')::date - 13
  and not exists (select 1 from public.banned_accounts b where b.account_id = r.account_id);

-- "Visitors reported being asked for …": the same kind of paper, at the same office, for the same service, from 2 or
-- more different people in the last 14 days. It is what people said; only a reviewed source changes a guide.
create view public.office_papers_public as
select office_id, service_id, kind, count(distinct account_id)::int as people, min(visit_day) as first_day, max(visit_day) as last_day
from public.office_reports_counted, unnest(paper_kinds) as kind
where service_id is not null
group by office_id, service_id, kind
having count(distinct account_id) >= 2;

revoke all on public.office_papers_public from anon, authenticated;
grant select on public.office_papers_public to anon, authenticated;
