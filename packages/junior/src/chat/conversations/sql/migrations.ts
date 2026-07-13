/** SQL schema migrations for durable Junior records. */
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  resolveMigrations,
  runMigrationJournal,
  type MigrationContextV1,
  type MigrationRunResult,
  type MigrationStateV1,
  type TypeScriptMigrationLoader,
} from "@sentry/junior-migrations";
import type { StateAdapter } from "chat";
import type { RedisStateAdapter } from "@chat-adapter/state-redis";
import type { JuniorSqlMigrationExecutor } from "@/db/db";
import { juniorSqlSchema as schema } from "@/db/schema";

const LEGACY_CORE_MIGRATION_IDS = [
  "0001_conversation_core",
  "0002_slack_destination_visibility_backfill",
  "0003_user_identities",
  "0004_actor_cutover",
  "0005_conversation_transcripts",
] as const;
const LEGACY_METRICS_MIGRATION_ID = "0006_conversation_metrics";
const MIGRATIONS_TABLE = "__drizzle_junior_core";

/** Resolve the packaged Drizzle migration directory in source or built output. */
function migrationFolder(): string {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const packageRoot =
    basename(moduleDir) === "dist"
      ? dirname(moduleDir)
      : basename(dirname(moduleDir)) === "dist"
        ? resolve(moduleDir, "../..")
        : resolve(moduleDir, "../../../..");
  return join(packageRoot, "migrations");
}

async function adoptLegacyMigrationState(
  executor: JuniorSqlMigrationExecutor,
  migrationsFolder: string,
): Promise<void> {
  const [tables] = await executor.query<{
    drizzleTable: string | null;
    legacyTable: string | null;
  }>(`
SELECT
  to_regclass('drizzle.__drizzle_junior_core')::text AS "drizzleTable",
  to_regclass('public.junior_schema_migrations')::text AS "legacyTable"
`);
  if (!tables?.legacyTable || tables.drizzleTable) {
    return;
  }

  const migrations = await resolveMigrations(migrationsFolder);
  const [metrics] = await executor.query<{ complete: boolean }>(`
SELECT count(*) = 4 AS complete
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'junior_conversations'
  AND column_name IN (
    'duration_ms',
    'usage_json',
    'execution_duration_ms',
    'execution_usage_json'
  )
`);
  const legacyRecords = await executor.query<{
    checksum: string;
    id: string;
  }>("SELECT id, checksum FROM junior_schema_migrations");
  const expectedIds = metrics?.complete
    ? [...LEGACY_CORE_MIGRATION_IDS, LEGACY_METRICS_MIGRATION_ID]
    : [...LEGACY_CORE_MIGRATION_IDS];
  const validIds = new Set(
    legacyRecords
      .filter((record) => record.checksum.trim().length > 0)
      .map((record) => record.id),
  );
  const missingIds = expectedIds.filter((id) => !validIds.has(id));
  if (missingIds.length > 0) {
    throw new Error(
      `Cannot adopt partial legacy core migration state; missing: ${missingIds.join(", ")}`,
    );
  }

  const migration = metrics?.complete ? migrations[1] : migrations[0];
  if (!migration) {
    throw new Error("No core Drizzle migrations were packaged");
  }

  await executor.transaction(async () => {
    await executor.execute("CREATE SCHEMA IF NOT EXISTS drizzle");
    await executor.execute(`
CREATE TABLE IF NOT EXISTS drizzle.__drizzle_junior_core (
  id SERIAL PRIMARY KEY,
  hash TEXT NOT NULL,
  created_at BIGINT
)
`);
    await executor.execute(
      `INSERT INTO drizzle.__drizzle_junior_core (hash, created_at)
       VALUES ($1, $2)`,
      [migration.hash, migration.when],
    );
  });
}

function migrationState(stateAdapter: StateAdapter): MigrationStateV1 {
  return {
    acquireLock: async (threadId, ttlMs) =>
      await stateAdapter.acquireLock(threadId, ttlMs),
    appendToList: async (key, value, options) => {
      await stateAdapter.appendToList(key, value, options);
    },
    connect: async () => {
      await stateAdapter.connect();
    },
    delete: async (key) => {
      await stateAdapter.delete(key);
    },
    get: async (key) => await stateAdapter.get<unknown>(key),
    getList: async (key) => await stateAdapter.getList(key),
    releaseLock: async (lock) => {
      await stateAdapter.releaseLock(lock);
    },
    set: async (key, value, ttlMs) => {
      await stateAdapter.set(key, value, ttlMs);
    },
    setIfNotExists: async (key, value, ttlMs) =>
      await stateAdapter.setIfNotExists(key, value, ttlMs),
  };
}

/** Project the executor onto the permanent SQL migration capability. */
function migrationSql(
  executor: JuniorSqlMigrationExecutor,
): MigrationContextV1["sql"] {
  return {
    db: executor.db.bind(executor),
    execute: executor.execute.bind(executor),
    query: executor.query.bind(executor),
    transaction: executor.transaction.bind(executor),
  };
}

export type MigrateSchemaOptions =
  | { mode?: "sql" }
  | {
      loadTypeScript: TypeScriptMigrationLoader;
      log?: MigrationContextV1["log"];
      mode: "all";
      redisStateAdapter?: RedisStateAdapter;
      stateAdapter: StateAdapter;
    };

export { schema };

/** Apply the packaged mixed migration journal, or SQL entries alone in tests. */
export async function migrateSchema(
  executor: JuniorSqlMigrationExecutor,
  options: MigrateSchemaOptions = { mode: "sql" },
): Promise<MigrationRunResult> {
  const migrationsFolder = migrationFolder();
  const runAll = options.mode === "all";
  const baseOptions = {
    beforeRun: async () => {
      await adoptLegacyMigrationState(executor, migrationsFolder);
    },
    executor,
    migrationsFolder,
    migrationsTable: MIGRATIONS_TABLE,
  };
  if (!runAll) {
    return await runMigrationJournal({ ...baseOptions, mode: "sql" });
  }
  return await runMigrationJournal({
    ...baseOptions,
    createContext: ({ progress }): MigrationContextV1 => ({
      log: options.log ?? (() => {}),
      progress,
      ...(options.redisStateAdapter
        ? {
            redis: {
              sendCommand: async <T>(args: readonly string[]) =>
                await options
                  .redisStateAdapter!.getClient()
                  .sendCommand<T>([...args]),
            },
          }
        : {}),
      sql: migrationSql(executor),
      state: migrationState(options.stateAdapter),
    }),
    loadTypeScript: options.loadTypeScript,
    mode: "all",
  });
}
