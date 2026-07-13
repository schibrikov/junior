---
title: "junior upgrade"
description: "Apply Junior schema and data migrations."
type: reference
summary: Move configured SQL schemas and persisted state forward after upgrades.
prerequisites:
  - /start-here/quickstart/
related:
  - /reference/config-and-env/
  - /cli/check/
  - /cli/snapshot-create/
---

Use `junior upgrade` after installing a Junior release that includes schema or
data migrations. The command mutates the configured SQL database and state
stores, so run it from the same app environment that has the production state
and SQL environment variables configured for the deployment you are upgrading.

## Usage

Run it from a project that already has `@sentry/junior` installed:

```bash
pnpm exec junior upgrade
```

The command takes no extra arguments.

## What it does

`junior upgrade` runs migrations sequentially. Core and plugin migration
directories use Drizzle Kit's ordered journal and may contain either generated
SQL schema migrations or TypeScript data migrations targeting a versioned
host capability API. Current
upgrade work includes:

- Apply core and enabled-plugin SQL schema migrations.
- Rewrite retained turn-session records from legacy storage shapes before the
  new runtime reads them.
- Move legacy `junior:conversation-work:*` Redis state into the newer conversation record and index state used by the durable worker and dashboard feed.
- Backfill retained conversation records into the shared Junior SQL database. The upgrade requires `DATABASE_URL`.

Completed journal entries are tracked individually, and TypeScript migrations
can checkpoint progress for safe retries. Legacy backfills remain idempotent:
rerunning them skips records that were already moved, removes stale legacy
index entries that no longer have a record, and upserts SQL conversation rows.
The SQL conversation backfill copies a bounded legacy slice of Redis
conversation metadata; after cutover, durable conversation metadata is written
to SQL while Redis remains the transcript and execution/cache store.

## Vercel deploys

Run `junior upgrade` from the Vercel build command when the deployment has access to the same `REDIS_URL`, `JUNIOR_STATE_KEY_PREFIX`, and `DATABASE_URL` used by production.

Use a build command like:

```bash
pnpm exec junior upgrade && pnpm build
```

For monorepos, keep the same prefix and replace the build command with the app-specific build:

```bash
pnpm exec junior upgrade && pnpm --filter <app> build
```

This keeps schema creation and SQL backfills out of request handlers. Runtime code trusts that the deployment ran `junior upgrade`; if schema is missing, the deployment is misconfigured and should fail clearly.

## Example output

Typical logs look like this:

```text
Running Junior upgrade migrations...
Running migration core-migrations...
Finished migration core-migrations: scanned=8 migrated=4 existing=4 missing=0 skipped=0
Running migration repair-conversation-usage...
Finished migration repair-conversation-usage: scanned=2 migrated=1 existing=1 missing=0
Running migration plugin-migrations...
Finished migration plugin-migrations: scanned=8 migrated=8 existing=0 missing=0 skipped=0
Junior upgrade complete.
```

## Failure behavior

If the configured state store is unavailable or a legacy record is malformed, the CLI exits non-zero and prints the underlying error:

```text
junior command failed: Legacy conversation work state is invalid for slack:C123:1712345.0001
```

Treat that as a deploy blocker for the affected environment. Check `REDIS_URL`, `JUNIOR_STATE_KEY_PREFIX`, `DATABASE_URL`, and the reported legacy record before retrying.

## Verification

After running the command:

1. Confirm the final log line includes `Junior upgrade complete`.
2. Confirm the migration summary has the expected `scanned` and `migrated` counts.
3. Run `pnpm exec junior check` before building or deploying the app.

## Next step

Run [junior check](/cli/check/) after the upgrade, then continue with [junior snapshot create](/cli/snapshot-create/) if your plugins need sandbox dependencies.
