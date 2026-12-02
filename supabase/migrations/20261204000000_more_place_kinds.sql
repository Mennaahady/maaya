-- More kinds of place people can add: schools, health, home repair, kiosks and more. The list matches PLACE_KINDS in src/lib/places/types.ts.
alter table public.user_places drop constraint user_places_kind_check;
alter table public.user_places add constraint user_places_kind_check check (kind in ('fawry', 'bank', 'office', 'post', 'police', 'supermarket', 'kiosk', 'bakery', 'pharmacy', 'copy', 'hardware', 'school', 'nursery', 'university', 'hospital', 'clinic', 'plumber', 'electrician', 'carpenter', 'hvac', 'mechanic', 'fuel'));
