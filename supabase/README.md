# Supabase setup for Ma’aya

The database lives in `migrations/`. The security rules are tested in a real Postgres by
`src/infrastructure/backend/rules.test.ts` (run `npm test`), with no Supabase account needed.

## First time

1. Create a Supabase project in an **EU region**. Keep the database password and the service role key out of the repo.
2. Install the Supabase CLI, then from the repo root:
   ```powershell
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
3. Put the project URL and the anon (public) key in `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`). With them unset the app runs with accounts switched off.

## Sign-in

In the dashboard, Authentication:
- **Email**: on. Use the one-time link ("magic link"). Set the Site URL and add every app origin under Redirect URLs.
- **Google** and **Apple**: add the client ids and secrets from your Google Cloud and Apple Developer accounts. Apple requires
  its sign-in button whenever another social sign-in is offered, so keep both or neither.
- Turn on email confirmations and rate limits. Do not allow sign-ups with a password: the app only uses links and providers.

## Moderators

A moderator can publish or reject stories, approve or reject added places, and read reports. Add one by hand in the SQL editor
(this is deliberately not possible from the app). Then open `/moderate` on the hosted site and sign in there (its address, `https://your-domain/moderate`, must be in the Redirect URLs):

```sql
insert into public.moderators (account_id) values ('<the person''s auth user id>');
```

## What the database promises

- A person reads and writes only their own rows. Everyone else sees only the public views, without account ids.
- Check-ins and ratings show publicly only when at least 5 different people have given one for the same step or place, and only accounts with a confirmed email at least 2 days old count (`eligible_accounts`). Turn on email confirmation or nothing will ever show.
- Stories and places reported by 3 or more of those accounts are hidden until a moderator resolves the reports. One account can confirm at most 30 places a day.
- `hit_rate_limit` is a shared counter used by the AI and rating routes (see `RATE_LIMIT_SECRET` in `.env.example`). It is callable by anyone, and only stores a bucket name and a time.
- Stories start held and are shown only after a moderator publishes them.
- A signed-in person can block whoever wrote a story or added a place (`block_author`). The public views then leave that writing out for them only. Anonymous and signed writing are blocked separately, so a block never reveals who wrote something anonymous. The table of blocks holds account ids and cannot be read directly.
- Emails and runs of 9 or more digits are refused in any text field, even if the app is bypassed.
- `delete_my_account()` removes the account and everything it wrote, including published stories.

## Changing the schema

Add a new file in `migrations/` with a later timestamp. Never edit an applied migration. Add a test to `rules.test.ts` for any new table or policy.
