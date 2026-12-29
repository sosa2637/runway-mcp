# Prisma migrations

The migration history is intentionally split into two ordered migrations:

1. `20261227000000_init` creates the eight foundational application tables and the `UserRole` / `GenerationStatus` enums.
2. `20261227000100_billing_core` adds the billing, wallet, payment, pricing, and beta-access tables.

## Existing Neon database (baseline procedure)

The current Neon default branch already contains the complete schema, but does not contain `_prisma_migrations`. Do not run `prisma migrate deploy` against that database until its migration history has been baselined.

After taking and verifying a recoverable backup, compare the live schema with both migration files. Only when they match exactly, register the existing migrations as applied:

```sh
npx prisma migrate resolve --applied 20261227000000_init
npx prisma migrate resolve --applied 20261227000100_billing_core
npx prisma migrate status
```

These commands write migration-history metadata. They do not create the application tables, but they must only be run against the verified target database.

## Fresh databases

For a new, empty database, use:

```sh
npx prisma migrate deploy
```

This applies the two migrations in timestamp order.

## Development

Use `npx prisma migrate dev` only with a disposable development database. Avoid `prisma db push` for production schema changes once migration history is established.
