-- People can also report a listing nobody here wrote: a place from the built-in directory or OpenStreetMap
-- (wrong details, or a phone number that should not be there). These reports never hide anything by themselves.
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('story', 'place', 'ai-answer', 'listing'));
