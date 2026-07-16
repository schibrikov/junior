import type {
  MigrationJsonValue,
  MigrationV1,
} from "@sentry/junior-migrations";
import { z } from "zod";

const TASK_INDEX_KEY = "junior:scheduler:tasks";
const TASK_KEY_PREFIX = "junior:scheduler:task:";
const ACTIVE_RUN_KEY_PREFIX = "junior:scheduler:active:";
const RUN_KEY_PREFIX = "junior:scheduler:run:";
const nonBlankStringSchema = z
  .string()
  .refine((value) => value.trim().length > 0);
const exactActorUserIdSchema = z
  .string()
  .min(1)
  .refine(
    (value) => value === value.trim() && value.toLowerCase() !== "unknown",
  );
const slackTeamIdSchema = z.string().regex(/^T[A-Z0-9]+$/);
const slackConversationIdSchema = z.string().regex(/^(C|G|D)[A-Z0-9]+$/);
const slackDestinationSchema = z
  .object({
    platform: z.literal("slack"),
    teamId: slackTeamIdSchema,
    channelId: slackConversationIdSchema,
  })
  .strict();
const pluginCredentialSubjectSchema = z.discriminatedUnion("allowedWhen", [
  z
    .object({
      type: z.literal("user"),
      userId: exactActorUserIdSchema,
      allowedWhen: z.literal("private-direct-conversation"),
    })
    .strict(),
  z
    .object({
      type: z.literal("user"),
      userId: exactActorUserIdSchema,
      allowedWhen: z.literal("scheduled-task"),
      taskId: nonBlankStringSchema.refine((value) => value === value.trim()),
    })
    .strict(),
]);
const taskPrincipalSchema = z
  .object({
    slackUserId: exactActorUserIdSchema,
    fullName: z.string().optional(),
    userName: z.string().optional(),
  })
  .strict();
const recurrenceSchema = z
  .object({
    dayOfMonth: z.number().optional(),
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
    interval: z.number(),
    month: z.number().optional(),
    startDate: z.string(),
    time: z.object({ hour: z.number(), minute: z.number() }).strict(),
    weekdays: z.array(z.number()).optional(),
  })
  .strict();
const taskFields = {
  id: z.string(),
  conversationAccess: z
    .object({
      audience: z.enum(["direct", "group", "channel"]),
      visibility: z.enum(["private", "public", "unknown"]),
    })
    .strict()
    .optional(),
  createdAtMs: z.number(),
  createdBy: taskPrincipalSchema,
  destination: slackDestinationSchema,
  executionActor: z
    .object({ platform: z.literal("system"), name: z.string() })
    .strict()
    .optional(),
  lastRunAtMs: z.number().optional(),
  nextRunAtMs: z.number().optional(),
  originalRequest: z.string().optional(),
  runNowAtMs: z.number().optional(),
  schedule: z
    .object({
      description: z.string(),
      kind: z.enum(["one_off", "recurring"]),
      recurrence: recurrenceSchema.optional(),
      timezone: z.string(),
    })
    .strict(),
  status: z.enum(["active", "paused", "blocked", "deleted"]),
  statusReason: z.string().optional(),
  task: z.object({ text: z.string() }).strict(),
  updatedAtMs: z.number(),
  version: z.number().optional(),
};
const currentTaskSchema = z
  .object({
    ...taskFields,
    credentialMode: z.enum(["system", "creator"]),
  })
  .strict();
const legacyTaskSchema = z
  .object({
    ...taskFields,
    credentialSubject: pluginCredentialSubjectSchema.optional(),
  })
  .strict();
const runSchema = z
  .object({
    id: z.string(),
    attempt: z.number(),
    claimedAtMs: z.number(),
    completedAtMs: z.number().optional(),
    dispatchId: z.string().optional(),
    errorMessage: z.string().optional(),
    idempotencyKey: z.string().optional(),
    resultMessageTs: z.string().optional(),
    scheduledForMs: z.number(),
    startedAtMs: z.number().optional(),
    status: z.enum([
      "pending",
      "running",
      "completed",
      "failed",
      "blocked",
      "skipped",
    ]),
    taskId: z.string(),
    taskVersion: z.number().optional(),
  })
  .strict();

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
  const current = currentTaskSchema.safeParse(record(value));
  if (current.success) {
    const { version: _version, ...task } = current.data;
    return task as JsonRecord;
  }
  const legacy = legacyTaskSchema.safeParse(record(value));
  if (!legacy.success) return undefined;
  const {
    credentialSubject: _credentialSubject,
    version: _version,
    ...task
  } = legacy.data;
  return {
    ...task,
    credentialMode: "system",
  } as JsonRecord;
}

function runRecord(value: unknown): JsonRecord | undefined {
  const parsed = runSchema.safeParse(record(value));
  if (!parsed.success) return undefined;
  const {
    idempotencyKey: _idempotencyKey,
    taskVersion: _taskVersion,
    ...run
  } = parsed.data;
  return run as JsonRecord;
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
      const [stored] = await context.database.query<{ record: unknown }>(
        "SELECT record FROM junior_scheduler_tasks WHERE id = $1 LIMIT 1",
        [id],
      );
      if (
        stored &&
        currentTaskSchema.safeParse(record(stored.record)).success
      ) {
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
      const [stored] = await context.database.query<{ record: unknown }>(
        "SELECT record FROM junior_scheduler_runs WHERE id = $1 LIMIT 1",
        [run.id],
      );
      if (stored && runRecord(stored.record)) {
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
