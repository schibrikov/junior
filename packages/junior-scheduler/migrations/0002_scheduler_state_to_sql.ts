import type {
  MigrationJsonValue,
  MigrationV1,
} from "@sentry/junior-migrations";

const TASK_INDEX_KEY = "junior:scheduler:tasks";
const TASK_KEY_PREFIX = "junior:scheduler:task:";
const ACTIVE_RUN_KEY_PREFIX = "junior:scheduler:active:";
const RUN_KEY_PREFIX = "junior:scheduler:run:";
const TASK_STATUSES = new Set(["active", "paused", "blocked", "deleted"]);
const RUN_STATUSES = new Set([
  "pending",
  "running",
  "completed",
  "failed",
  "blocked",
  "skipped",
]);

type JsonRecord = Record<string, MigrationJsonValue>;

function record(value: unknown): JsonRecord | undefined {
  if (typeof value === "string") {
    try {
      return record(JSON.parse(value));
    } catch {
      return undefined;
    }
  }
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : undefined;
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter((item): item is string => typeof item === "string"),
        ),
      ]
    : [];
}

function finiteNumber(
  value: MigrationJsonValue | undefined,
): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function taskRecord(value: unknown): JsonRecord | undefined {
  const task = record(value);
  const destination = record(task?.destination);
  const spec = record(task?.task);
  const id = task?.id;
  const status = task?.status;
  const createdAtMs = finiteNumber(task?.createdAtMs);
  if (
    !task ||
    typeof id !== "string" ||
    typeof destination?.teamId !== "string" ||
    typeof spec?.text !== "string" ||
    typeof status !== "string" ||
    !TASK_STATUSES.has(status) ||
    createdAtMs === undefined
  ) {
    return undefined;
  }
  const {
    credentialSubject: _credentialSubject,
    version: _version,
    ...current
  } = task;
  return {
    ...current,
    credentialMode: current.credentialMode === "creator" ? "creator" : "system",
  };
}

function runRecord(value: unknown): JsonRecord | undefined {
  const run = record(value);
  const id = run?.id;
  const taskId = run?.taskId;
  const status = run?.status;
  const scheduledForMs = finiteNumber(run?.scheduledForMs);
  if (
    !run ||
    typeof id !== "string" ||
    typeof taskId !== "string" ||
    typeof status !== "string" ||
    !RUN_STATUSES.has(status) ||
    scheduledForMs === undefined
  ) {
    return undefined;
  }
  const {
    idempotencyKey: _idempotencyKey,
    taskVersion: _taskVersion,
    ...current
  } = run;
  return current;
}

const migration = {
  apiVersion: 1,
  async up(context) {
    const ids = strings(await context.state.get(TASK_INDEX_KEY));
    let existing = 0;
    let migrated = 0;
    let missing = 0;
    const tasks: JsonRecord[] = [];

    for (const id of ids) {
      const task = taskRecord(
        await context.state.get(`${TASK_KEY_PREFIX}${id}`),
      );
      if (!task) {
        missing += 1;
        continue;
      }
      tasks.push(task);
      const [stored] = await context.database.query<{ id: string }>(
        "SELECT id FROM junior_scheduler_tasks WHERE id = $1 LIMIT 1",
        [id],
      );
      if (stored) {
        existing += 1;
        continue;
      }
      const destination = record(task.destination)!;
      await context.database.execute(
        `INSERT INTO junior_scheduler_tasks
         (id, team_id, status, next_run_at_ms, run_now_at_ms, created_at_ms, record)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           team_id = excluded.team_id,
           status = excluded.status,
           next_run_at_ms = excluded.next_run_at_ms,
           run_now_at_ms = excluded.run_now_at_ms,
           created_at_ms = excluded.created_at_ms,
           record = excluded.record`,
        [
          id,
          destination.teamId,
          task.status,
          finiteNumber(task.nextRunAtMs) ?? null,
          finiteNumber(task.runNowAtMs) ?? null,
          finiteNumber(task.createdAtMs),
          JSON.stringify(task),
        ],
      );
      migrated += 1;
    }

    const runs: JsonRecord[] = [];
    for (const task of tasks) {
      const active = record(
        await context.state.get(`${ACTIVE_RUN_KEY_PREFIX}${task.id}`),
      );
      if (typeof active?.runId !== "string") {
        continue;
      }
      const run = runRecord(
        await context.state.get(`${RUN_KEY_PREFIX}${active.runId}`),
      );
      if (run && (run.status === "pending" || run.status === "running")) {
        runs.push(run);
      }
    }

    for (const run of runs) {
      const [stored] = await context.database.query<{ id: string }>(
        "SELECT id FROM junior_scheduler_runs WHERE id = $1 LIMIT 1",
        [run.id],
      );
      if (stored) {
        existing += 1;
        continue;
      }
      await context.database.execute(
        `INSERT INTO junior_scheduler_runs
         (id, task_id, status, scheduled_for_ms, record)
         VALUES ($1, $2, $3, $4, $5::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           task_id = excluded.task_id,
           status = excluded.status,
           scheduled_for_ms = excluded.scheduled_for_ms,
           record = excluded.record`,
        [
          run.id,
          run.taskId,
          run.status,
          finiteNumber(run.scheduledForMs),
          JSON.stringify(run),
        ],
      );
      migrated += 1;
    }

    return {
      existing,
      migrated,
      missing,
      scanned: ids.length + runs.length,
    };
  },
} satisfies MigrationV1;

export default migration;
