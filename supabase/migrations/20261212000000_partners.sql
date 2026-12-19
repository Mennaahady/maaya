-- Partners: businesses that pay to be listed (or try a free pilot). The owner adds, changes and switches them off
-- in the Supabase dashboard (Table editor, `partners`), and the website and the apps show the change within a few
-- minutes, with no deploy and no app release. How to: docs/PARTNERS.md.
--
-- A listing is advertising, not guidance. The app shows it under a "Paid partner" (or "Pilot partner") flag, apart
-- from the checked steps, and only says what the business told us.
--
-- `topics` decides where a partner card shows besides the Partners screen: under an AI answer or a service's
-- steps that are about one of the topics. A topic is a service id (for example 'notary-appointment') or a topic
-- id from src/lib/procedures/categories.ts (for example 'visiting', 'customs', 'property'). No topics: the
-- Partners screen only.
--
-- `starts_on` and `ends_on` are days in Cairo time. A listing shows from its first day to its last, both included,
-- so a paid period ends by itself.

create table public.partners (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  offer_en text not null check (char_length(btrim(offer_en)) between 1 and 400),
  offer_ar text not null check (char_length(btrim(offer_ar)) between 1 and 400),
  -- In international form, as it is read out: digits and spaces, may start with +.
  phone text not null check (phone ~ '^\+?[0-9 ]{7,20}$'),
  website text not null check (website ~ '^https://[^\s@]+$' and char_length(website) <= 200),
  -- A logo file of ours: one carried in the app (/partners/<file>) or one uploaded to the partner-logos bucket
  -- (/partners/logos/<file>). Never another site. A changed logo needs a new file name.
  logo_path text not null check (logo_path ~ '^/partners/(logos/)?[a-z0-9-]+\.(svg|png|webp|jpg)$'),
  logo_width integer not null check (logo_width between 1 and 2000),
  logo_height integer not null check (logo_height between 1 and 2000),
  -- True for a free trial: the card says "Pilot partner", never "Paid partner".
  pilot boolean not null default false,
  topics text[] not null default '{}' check (cardinality(topics) <= 30),
  starts_on date,
  ends_on date,
  -- Switch a partner off without deleting the row.
  active boolean not null default true,
  -- Order on the Partners screen and among cards that fit the same answer: lower first.
  rank integer not null default 100,
  created_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

alter table public.partners enable row level security;
revoke all on public.partners from public, anon, authenticated;
grant select on public.partners to anon, authenticated;

-- Anyone may read the listings that are live today, which is what the website serves. Nothing else.
create policy "live partners are public" on public.partners for select to anon, authenticated using (
  active
  and (starts_on is null or starts_on <= (now() at time zone 'Africa/Cairo')::date)
  and (ends_on is null or ends_on >= (now() at time zone 'Africa/Cairo')::date)
);

-- The partner listed before this table existed. Its logo is carried in the app.
insert into public.partners (id, name, offer_en, offer_ar, phone, website, logo_path, logo_width, logo_height, topics, rank)
values (
  'ankhora',
  'Ankhora',
  'Private tours in Giza, Cairo, Luxor, Aswan, Alexandria, and Hurghada and the Red Sea, arranged by Karim. Ask what is included and the price before you agree.',
  'جولات خاصة في الجيزة والقاهرة والأقصر وأسوان وإسكندرية والغردقة والبحر الأحمر، بيرتّبها كريم. اسأل عن اللي داخل فيها وعن السعر قبل ما توافق.',
  '+20 15 54461157',
  'https://ankhoraegypt.com/',
  '/partners/ankhora.svg',
  348,
  94,
  -- Tours: shown under answers about visas and visiting Egypt. Change it in the dashboard.
  '{visiting}',
  100
) on conflict (id) do nothing;

-- Logos uploaded in the dashboard (Storage, bucket partner-logos). Public to read, so the website can pass them
-- on; only the owner can upload.
-- Only where Supabase storage exists, so the migration also runs on a plain Postgres in the tests.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('partner-logos', 'partner-logos', true, 512000, array['image/svg+xml', 'image/png', 'image/webp', 'image/jpeg'])
    on conflict (id) do nothing;
  end if;
end;
$$;
