# PostgreSQL foundation

The project uses PostgreSQL as its planned source of truth. This foundation creates only a migration ledger; it does not create user, conversation, checklist, or community tables before retention and product details are finalized.

## Local setup

Create a local database named `egypt_explained`, set `DATABASE_URL` in `.env.local`, and apply `migrations/0001_initial.sql` with your local PostgreSQL client. The application reads this variable only in server-side code. Never use a `NEXT_PUBLIC_` prefix for credentials.

A local PostgreSQL server was not found in the development environment, so applying the migration against a live database remains to be done when one is available. PostgreSQL enforces declared foreign keys by default; domain foreign keys will be added and integration-tested with the first product tables.

## Migration policy

- Migrations are numbered and immutable after application.
- Apply in order and record each version in `schema_migrations`.
- Back up before any production migration.
- The first product migration must follow approved retention/deletion choices and source schema review.
