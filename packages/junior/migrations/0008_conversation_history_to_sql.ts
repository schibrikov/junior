// @ts-nocheck -- frozen migration capsule; do not refactor against current Junior internals.
/* eslint-disable no-unused-vars */

// packages/junior/src/chat/conversations/legacy-import.ts
import { isDeepStrictEqual } from "node:util";
import { eq as eq3 } from "drizzle-orm";
import { z as z4 } from "zod";

// migration:visible
import { toMigrationStoredConversationMessage } from "@sentry/junior/migration-helpers/v1";

// migration:state
function getStateAdapter() {
  throw new Error("state adapter required");
}

// migration:session-log
import {
  migrationContextProvenance,
  migrationLegacyActorProvenance,
  decodeMigrationSessionLogEntry,
  migrationPiMessageProvenanceSchema,
} from "@sentry/junior/migration-helpers/v1";

// migration:advisor
import { createMigrationLegacyAdvisorSessionReader } from "@sentry/junior/migration-helpers/v1";

// migration:db-schema
import {
  migrationJuniorAgentSteps,
  migrationJuniorConversationMessages,
  migrationJuniorConversations,
} from "@sentry/junior/migration-helpers/v1";

// packages/junior/src/chat/conversations/sql/history.ts
import { and, asc, eq, isNotNull, sql as sql2 } from "drizzle-orm";

// packages/junior/src/chat/conversations/history.ts
import { z as z3 } from "zod";

// packages/junior/src/chat/pi/messages.ts
import { z } from "zod";
var piMessageSchema = z
  .object({
    role: z.string(),
  })
  .passthrough()
  .transform((value) => value);
var piContentMessageSchema = z
  .object({
    content: z.array(z.unknown()),
    role: z.string().min(1),
  })
  .passthrough()
  .transform((value) => value);

// packages/junior/src/chat/model-profile.ts
import { z as z2 } from "zod";
var modelProfileSchema = z2.string().regex(/^[a-z][a-z0-9_-]*$/);

// packages/junior/src/chat/conversations/history.ts
var handoffModelProfileSchema = modelProfileSchema.refine(
  (profile) => profile !== "standard",
  "handoff profile must not be standard",
);
var piMessageStepEntrySchema = z3.object({
  type: z3.literal("pi_message"),
  schemaVersion: z3.number().int().optional(),
  message: piMessageSchema,
  provenance: migrationPiMessageProvenanceSchema.optional(),
});
var contextEpochStartedEntrySchema = z3.union([
  z3
    .object({
      type: z3.literal("context_epoch_started"),
      reason: z3.literal("initial"),
      modelProfile: z3.literal("standard"),
      modelId: z3.string().min(1),
    })
    .strict(),
  z3
    .object({
      type: z3.literal("context_epoch_started"),
      reason: z3.literal("handoff"),
      modelProfile: handoffModelProfileSchema,
      modelId: z3.string().min(1),
    })
    .strict(),
  z3
    .object({
      type: z3.literal("context_epoch_started"),
      reason: z3.union([z3.literal("compaction"), z3.literal("rollback")]),
      // This historical migration permanently accepts deployed markers that
      // predate model bindings.
      modelProfile: z3.undefined().optional(),
      modelId: z3.undefined().optional(),
    })
    .strict(),
  z3
    .object({
      type: z3.literal("context_epoch_started"),
      reason: z3.union([z3.literal("compaction"), z3.literal("rollback")]),
      modelProfile: modelProfileSchema,
      modelId: z3.string().min(1),
    })
    .strict(),
]);
var piMessageStepSchema = z3
  .object({
    message: piMessageSchema,
    createdAtMs: z3.number().finite(),
    provenance: migrationPiMessageProvenanceSchema.optional(),
  })
  .strict();
var contextEpochStartSchema = z3.discriminatedUnion("reason", [
  z3
    .object({
      reason: z3.literal("initial"),
      modelProfile: z3.literal("standard"),
      modelId: z3.string().min(1),
      messages: z3.array(piMessageStepSchema),
    })
    .strict(),
  z3
    .object({
      reason: z3.literal("handoff"),
      modelProfile: handoffModelProfileSchema,
      modelId: z3.string().min(1),
      messages: z3.array(piMessageStepSchema),
    })
    .strict(),
  z3
    .object({
      reason: z3.union([z3.literal("compaction"), z3.literal("rollback")]),
      modelProfile: modelProfileSchema,
      modelId: z3.string().min(1),
      messages: z3.array(piMessageStepSchema),
    })
    .strict(),
]);
var mcpProviderConnectedEntrySchema = z3.object({
  type: z3.literal("mcp_provider_connected"),
  provider: z3.string().min(1),
});
var authorizationKindSchema = z3.union([
  z3.literal("plugin"),
  z3.literal("mcp"),
]);
var authorizationRequestedEntrySchema = z3.object({
  type: z3.literal("authorization_requested"),
  kind: authorizationKindSchema,
  provider: z3.string().min(1),
  actorId: z3.string().min(1),
  authorizationId: z3.string().min(1),
  delivery: z3.union([
    z3.literal("private_link_sent"),
    z3.literal("private_link_reused"),
  ]),
});
var authorizationCompletedEntrySchema = z3.object({
  type: z3.literal("authorization_completed"),
  kind: authorizationKindSchema,
  provider: z3.string().min(1),
  actorId: z3.string().min(1),
  authorizationId: z3.string().min(1),
});
var toolExecutionStartedEntrySchema = z3.object({
  type: z3.literal("tool_execution_started"),
  toolCallId: z3.string().min(1),
  toolName: z3.string().min(1),
  args: z3.unknown().optional(),
});
var visibleContextCompactedEntrySchema = z3.object({
  type: z3.literal("visible_context_compacted"),
  compactions: z3.array(
    z3.object({
      coveredMessageIds: z3.array(z3.string()),
      createdAtMs: z3.number(),
      id: z3.string().min(1),
      summary: z3.string(),
    }),
  ),
});
var subagentStartedEntrySchema = z3
  .object({
    type: z3.literal("subagent_started"),
    subagentInvocationId: z3.string().min(1),
    subagentKind: z3.string().min(1),
    modelId: z3.string().min(1).optional(),
    parentToolCallId: z3.string().min(1).optional(),
    reasoningLevel: z3.string().min(1).optional(),
    childConversationId: z3.string().min(1),
    historyMode: z3.union([z3.literal("isolated"), z3.literal("shared")]),
  })
  .strict();
var subagentEndedEntrySchema = z3.object({
  type: z3.literal("subagent_ended"),
  subagentInvocationId: z3.string().min(1),
  outcome: z3.union([
    z3.literal("success"),
    z3.literal("error"),
    z3.literal("aborted"),
  ]),
  errorCode: z3.string().min(1).optional(),
});
var appendableAgentStepEntrySchema = z3.union([
  piMessageStepEntrySchema,
  mcpProviderConnectedEntrySchema,
  authorizationRequestedEntrySchema,
  authorizationCompletedEntrySchema,
  toolExecutionStartedEntrySchema,
  visibleContextCompactedEntrySchema,
  subagentStartedEntrySchema,
  subagentEndedEntrySchema,
]);
var agentStepEntrySchema = z3.union([
  appendableAgentStepEntrySchema,
  contextEpochStartedEntrySchema,
]);
var newAgentStepSchema = z3
  .object({
    entry: appendableAgentStepEntrySchema,
    createdAtMs: z3.number().finite(),
  })
  .strict();

// packages/junior/src/chat/conversations/sql/conversation-row.ts
import { sql } from "drizzle-orm";
async function ensureConversationRow(executor, conversationId, atMs) {
  const at = new Date(atMs);
  await executor
    .db()
    .insert(migrationJuniorConversations)
    .values({
      conversationId,
      createdAt: at,
      lastActivityAt: at,
      updatedAt: at,
      executionStatus: "idle",
    })
    .onConflictDoUpdate({
      target: migrationJuniorConversations.conversationId,
      set: {
        lastActivityAt: sql`greatest(${migrationJuniorConversations.lastActivityAt}, excluded.last_activity_at)`,
        updatedAt: sql`greatest(${migrationJuniorConversations.updatedAt}, excluded.updated_at)`,
        transcriptPurgedAt: null,
      },
    });
}

// packages/junior/src/db/postgres-json.ts
function sanitizePostgresJson(value) {
  if (typeof value === "string") {
    return value.replaceAll("\0", " ");
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePostgresJson(item));
  }
  if (value === null || typeof value !== "object") {
    return value;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      sanitizePostgresJson(item),
    ]),
  );
}

// packages/junior/src/chat/conversations/sql/history.ts
function messageRole(entry) {
  if (entry.type !== "pi_message") {
    return null;
  }
  const role = entry.message.role;
  return typeof role === "string" ? role : null;
}
function insertFromStep(conversationId, seq, contextEpoch, step) {
  const { type, ...payload } = agentStepEntrySchema.parse(step.entry);
  return {
    conversationId,
    seq,
    contextEpoch,
    type,
    role: messageRole(step.entry),
    payload: sanitizePostgresJson(payload),
    createdAt: new Date(step.createdAtMs),
  };
}
function stepFromRow(row) {
  const entry = agentStepEntrySchema.parse({ type: row.type, ...row.payload });
  return {
    seq: row.seq,
    contextEpoch: row.contextEpoch,
    createdAtMs: row.createdAt.getTime(),
    entry,
  };
}
function piMessageStep(step) {
  return {
    entry: {
      type: "pi_message",
      message: step.message,
      ...(step.provenance ? { provenance: step.provenance } : {}),
    },
    createdAtMs: step.createdAtMs,
  };
}
var SqlAgentStepStore = class {
  constructor(executor) {
    this.executor = executor;
  }
  executor;
  async append(conversationId, steps) {
    const parsed = steps.map((step) => newAgentStepSchema.parse(step));
    if (parsed.length === 0) {
      return;
    }
    const newestCreatedAtMs = Math.max(
      ...parsed.map((step) => step.createdAtMs),
    );
    await this.executor.transaction(async () => {
      await ensureConversationRow(
        this.executor,
        conversationId,
        newestCreatedAtMs,
      );
      await this.executor
        .db()
        .update(migrationJuniorConversations)
        .set({ archivedAt: null })
        .where(
          and(
            eq(migrationJuniorConversations.conversationId, conversationId),
            isNotNull(migrationJuniorConversations.archivedAt),
          ),
        );
      const cursor = await this.readCursor(conversationId);
      const contextEpoch = cursor.maxEpoch ?? 0;
      let seq = cursor.nextSeq;
      const rows = parsed.map((step) =>
        insertFromStep(conversationId, seq++, contextEpoch, step),
      );
      await this.executor.db().insert(migrationJuniorAgentSteps).values(rows);
    });
  }
  async startEpoch(conversationId, opts) {
    const parsed = contextEpochStartSchema.parse(opts);
    await this.executor.transaction(async () => {
      await ensureConversationRow(this.executor, conversationId, Date.now());
      await this.executor
        .db()
        .update(migrationJuniorConversations)
        .set({ archivedAt: null })
        .where(
          and(
            eq(migrationJuniorConversations.conversationId, conversationId),
            isNotNull(migrationJuniorConversations.archivedAt),
          ),
        );
      const cursor = await this.readCursor(conversationId);
      const contextEpoch =
        parsed.reason === "initial"
          ? (cursor.maxEpoch ?? 0)
          : (cursor.maxEpoch ?? -1) + 1;
      let seq = cursor.nextSeq;
      const { messages, ...binding } = parsed;
      const marker = {
        entry: { type: "context_epoch_started", ...binding },
        createdAtMs: Date.now(),
      };
      const rows = [marker, ...messages.map(piMessageStep)].map((step) =>
        insertFromStep(conversationId, seq++, contextEpoch, step),
      );
      await this.executor.db().insert(migrationJuniorAgentSteps).values(rows);
    });
  }
  async loadCurrentEpoch(conversationId) {
    const cursor = await this.readCursor(conversationId);
    if (cursor.maxEpoch === null) {
      return [];
    }
    const rows = await this.executor
      .db()
      .select()
      .from(migrationJuniorAgentSteps)
      .where(
        and(
          eq(migrationJuniorAgentSteps.conversationId, conversationId),
          eq(migrationJuniorAgentSteps.contextEpoch, cursor.maxEpoch),
        ),
      )
      .orderBy(asc(migrationJuniorAgentSteps.seq));
    return rows.map(stepFromRow);
  }
  async loadHistory(conversationId) {
    const rows = await this.executor
      .db()
      .select()
      .from(migrationJuniorAgentSteps)
      .where(eq(migrationJuniorAgentSteps.conversationId, conversationId))
      .orderBy(asc(migrationJuniorAgentSteps.seq));
    return rows.map(stepFromRow);
  }
  /** Read the next `seq` and current highest epoch for one conversation. */
  async readCursor(conversationId) {
    const rows = await this.executor
      .db()
      .select({
        maxSeq: sql2`max(${migrationJuniorAgentSteps.seq})`,
        maxEpoch: sql2`max(${migrationJuniorAgentSteps.contextEpoch})`,
      })
      .from(migrationJuniorAgentSteps)
      .where(eq(migrationJuniorAgentSteps.conversationId, conversationId));
    const maxSeq = rows[0]?.maxSeq;
    const maxEpoch = rows[0]?.maxEpoch;
    return {
      maxEpoch:
        maxEpoch === null || maxEpoch === void 0 ? null : Number(maxEpoch),
      nextSeq: maxSeq === null || maxSeq === void 0 ? 0 : Number(maxSeq) + 1,
    };
  }
};
function createSqlAgentStepStore(executor) {
  return new SqlAgentStepStore(executor);
}

// packages/junior/src/chat/conversations/sql/legacy-history-import.ts
import { eq as eq2, sql as sql3 } from "drizzle-orm";

// migration:xml
import { migrationUnescapeXml } from "@sentry/junior/migration-helpers/v1";

// packages/junior/src/chat/conversations/sql/legacy-history-import.ts
var INITIAL_SESSION_ID = "session_0";
var ADVISOR_TASK_OPEN = "<advisor-task>\n";
var ADVISOR_TASK_CLOSE = "\n</advisor-task>";
var ADVISOR_CONTEXT_OPEN = "<executor-context>\n";
var ADVISOR_CONTEXT_CLOSE = "\n</executor-context>";
function importedAdvisorChildConversationId(parentConversationId) {
  return `advisor:${parentConversationId}`;
}
function epochFromSessionId(sessionId) {
  const match = /^session_(\d+)$/.exec(sessionId);
  return match ? Number(match[1]) : 0;
}
function messageTimestampMs(message) {
  const timestamp = message.timestamp;
  return typeof timestamp === "number" ? timestamp : void 0;
}
function readAdvisorRequest(text) {
  if (
    !text.startsWith(ADVISOR_TASK_OPEN) ||
    !text.endsWith(ADVISOR_CONTEXT_CLOSE)
  ) {
    return void 0;
  }
  const taskEnd = text.indexOf(ADVISOR_TASK_CLOSE, ADVISOR_TASK_OPEN.length);
  if (taskEnd < 0) {
    return void 0;
  }
  const contextStart = taskEnd + ADVISOR_TASK_CLOSE.length + 2;
  if (!text.startsWith(ADVISOR_CONTEXT_OPEN, contextStart)) {
    return void 0;
  }
  const task = text.slice(ADVISOR_TASK_OPEN.length, taskEnd);
  const context = text.slice(
    contextStart + ADVISOR_CONTEXT_OPEN.length,
    -ADVISOR_CONTEXT_CLOSE.length,
  );
  return `${migrationUnescapeXml(task)}

Executor context:
${migrationUnescapeXml(context)}`;
}
function normalizeAdvisorMessage(message) {
  const record = message;
  if (record.role !== "user" || !Array.isArray(record.content)) {
    return message;
  }
  let changed = false;
  const content = record.content.map((part) => {
    if (
      !part ||
      typeof part !== "object" ||
      part.type !== "text" ||
      typeof part.text !== "string"
    ) {
      return part;
    }
    const text = readAdvisorRequest(part.text);
    if (text === void 0) {
      return part;
    }
    changed = true;
    return { ...part, text };
  });
  return changed ? { ...record, content } : message;
}
function piEntryProvenance(entry) {
  if (entry.provenance) {
    return entry.provenance;
  }
  if (entry.actor) {
    return migrationLegacyActorProvenance(entry.actor);
  }
  return migrationContextProvenance;
}
function convertLegacySessionLog(args) {
  const steps = [];
  const fallback = args.fallbackCreatedAtMs;
  let advisorChildConversationId;
  let seq = 0;
  const push = (contextEpoch, entry, createdAtMs) => {
    steps.push({ seq, contextEpoch, entry, createdAtMs });
    seq += 1;
  };
  for (const entry of args.entries) {
    const epoch = epochFromSessionId(entry.sessionId ?? INITIAL_SESSION_ID);
    switch (entry.type) {
      case "pi_message": {
        push(
          epoch,
          {
            type: "pi_message",
            message: entry.message,
            provenance: piEntryProvenance(entry),
          },
          messageTimestampMs(entry.message) ?? fallback,
        );
        break;
      }
      case "projection_reset": {
        const provenance =
          entry.provenance ??
          entry.messages.map(() => migrationContextProvenance);
        if (provenance.length !== entry.messages.length) {
          throw new Error(
            "projection_reset provenance must align one-to-one with messages",
          );
        }
        push(
          epoch,
          { type: "context_epoch_started", reason: "compaction" },
          fallback,
        );
        entry.messages.forEach((message, index) => {
          push(
            epoch,
            {
              type: "pi_message",
              message,
              provenance: provenance[index],
            },
            messageTimestampMs(message) ?? fallback,
          );
        });
        break;
      }
      case "mcp_provider_connected": {
        push(
          epoch,
          { type: "mcp_provider_connected", provider: entry.provider },
          fallback,
        );
        break;
      }
      case "authorization_requested": {
        push(
          epoch,
          {
            type: "authorization_requested",
            kind: entry.kind,
            provider: entry.provider,
            actorId: entry.actorId,
            authorizationId: entry.authorizationId,
            delivery: entry.delivery,
          },
          entry.createdAtMs,
        );
        break;
      }
      case "authorization_completed": {
        push(
          epoch,
          {
            type: "authorization_completed",
            kind: entry.kind,
            provider: entry.provider,
            actorId: entry.actorId,
            authorizationId: entry.authorizationId,
          },
          entry.createdAtMs,
        );
        break;
      }
      case "tool_execution_started": {
        push(
          epoch,
          {
            type: "tool_execution_started",
            toolCallId: entry.toolCallId,
            toolName: entry.toolName,
            ...(entry.args !== void 0 ? { args: entry.args } : {}),
          },
          entry.createdAtMs,
        );
        break;
      }
      case "subagent_started": {
        const childConversationId = importedAdvisorChildConversationId(
          args.conversationId,
        );
        advisorChildConversationId = childConversationId;
        push(
          epoch,
          {
            type: "subagent_started",
            subagentInvocationId: entry.subagentInvocationId,
            subagentKind: entry.subagentKind,
            ...(entry.parentToolCallId
              ? { parentToolCallId: entry.parentToolCallId }
              : {}),
            childConversationId,
            historyMode: "shared",
          },
          entry.createdAtMs,
        );
        break;
      }
      case "subagent_ended": {
        push(
          epoch,
          {
            type: "subagent_ended",
            subagentInvocationId: entry.subagentInvocationId,
            outcome: entry.outcome,
            ...(entry.errorCode ? { errorCode: entry.errorCode } : {}),
          },
          entry.createdAtMs,
        );
        break;
      }
      case "actor_recorded": {
        break;
      }
    }
  }
  return {
    steps,
    ...(advisorChildConversationId ? { advisorChildConversationId } : {}),
  };
}
function convertAdvisorMessages(messages, fallbackCreatedAtMs) {
  return messages.map((sourceMessage, seq) => {
    const message = normalizeAdvisorMessage(sourceMessage);
    return {
      seq,
      contextEpoch: 0,
      entry: {
        type: "pi_message",
        message,
        provenance: migrationContextProvenance,
      },
      createdAtMs: messageTimestampMs(message) ?? fallbackCreatedAtMs,
    };
  });
}
function messageRole2(entry) {
  if (entry.type !== "pi_message") {
    return null;
  }
  const role = entry.message.role;
  return typeof role === "string" ? role : null;
}
function insertRow(conversationId, step) {
  const { type, ...payload } = agentStepEntrySchema.parse(step.entry);
  return {
    conversationId,
    seq: step.seq,
    contextEpoch: step.contextEpoch,
    type,
    role: messageRole2(step.entry),
    payload: sanitizePostgresJson(payload),
    createdAt: new Date(step.createdAtMs),
  };
}
async function writeLegacyImport(executor, args) {
  return executor.withLock(
    `junior_conversation:legacy-import:${args.conversationId}`,
    () =>
      executor.transaction(async () => {
        const db = executor.db();
        const conversations = await db
          .select({
            transcriptPurgedAt: migrationJuniorConversations.transcriptPurgedAt,
          })
          .from(migrationJuniorConversations)
          .where(
            eq2(
              migrationJuniorConversations.conversationId,
              args.conversationId,
            ),
          )
          .for("update");
        if (conversations[0]?.transcriptPurgedAt) {
          return false;
        }
        const existing = await db
          .select({ seq: migrationJuniorAgentSteps.seq })
          .from(migrationJuniorAgentSteps)
          .where(
            eq2(migrationJuniorAgentSteps.conversationId, args.conversationId),
          )
          .limit(1);
        if (existing.length > 0) {
          return false;
        }
        const createdAt = new Date(args.fallbackCreatedAtMs);
        await ensureConversationRow2(
          executor,
          args.conversationId,
          createdAt,
          new Date(args.lastActivityAtMs),
        );
        if (args.messages && args.messages.length > 0) {
          await db
            .insert(migrationJuniorConversationMessages)
            .values(
              args.messages.map((message) => ({
                conversationId: args.conversationId,
                messageId: message.messageId,
                role: message.role,
                authorIdentityId: message.authorIdentityId ?? null,
                text: message.text,
                meta: message.meta ?? null,
                repliedAt:
                  message.repliedAtMs === void 0
                    ? null
                    : new Date(message.repliedAtMs),
                createdAt: new Date(message.createdAtMs),
              })),
            )
            .onConflictDoUpdate({
              target: [
                migrationJuniorConversationMessages.conversationId,
                migrationJuniorConversationMessages.messageId,
              ],
              set: {
                meta: sql3`nullif(coalesce(${migrationJuniorConversationMessages.meta}, '{}'::jsonb) || coalesce(excluded.meta, '{}'::jsonb), '{}'::jsonb)`,
                repliedAt: sql3`coalesce(${migrationJuniorConversationMessages.repliedAt}, excluded.replied_at)`,
              },
            });
        }
        if (args.steps.length > 0) {
          await db
            .insert(migrationJuniorAgentSteps)
            .values(
              args.steps.map((step) => insertRow(args.conversationId, step)),
            );
        }
        if (args.child) {
          const childCreatedAtMs =
            args.child.steps.length > 0
              ? Math.min(...args.child.steps.map((step) => step.createdAtMs))
              : args.fallbackCreatedAtMs;
          const childLastActivityAtMs =
            args.child.steps.length > 0
              ? Math.max(...args.child.steps.map((step) => step.createdAtMs))
              : childCreatedAtMs;
          await ensureChildConversationRow(
            executor,
            args.child.conversationId,
            args.conversationId,
            new Date(childCreatedAtMs),
            new Date(childLastActivityAtMs),
          );
          if (args.child.steps.length > 0) {
            await db
              .insert(migrationJuniorAgentSteps)
              .values(
                args.child.steps.map((step) =>
                  insertRow(args.child.conversationId, step),
                ),
              );
          }
        }
        return true;
      }),
  );
}
async function ensureConversationRow2(
  executor,
  conversationId,
  createdAt,
  lastActivityAt,
) {
  await executor
    .db()
    .insert(migrationJuniorConversations)
    .values({
      conversationId,
      schemaVersion: 1,
      createdAt,
      lastActivityAt,
      updatedAt: lastActivityAt,
      executionStatus: "idle",
    })
    .onConflictDoUpdate({
      target: migrationJuniorConversations.conversationId,
      set: {
        createdAt: sql3`least(${migrationJuniorConversations.createdAt}, excluded.created_at)`,
        lastActivityAt: sql3`greatest(${migrationJuniorConversations.lastActivityAt}, excluded.last_activity_at)`,
        updatedAt: sql3`greatest(${migrationJuniorConversations.updatedAt}, excluded.updated_at)`,
      },
    });
}
async function ensureChildConversationRow(
  executor,
  childConversationId,
  parentConversationId,
  createdAt,
  lastActivityAt,
) {
  await ensureConversationRow2(
    executor,
    parentConversationId,
    createdAt,
    lastActivityAt,
  );
  await executor
    .db()
    .insert(migrationJuniorConversations)
    .values({
      conversationId: childConversationId,
      schemaVersion: 1,
      parentConversationId,
      createdAt,
      lastActivityAt,
      updatedAt: lastActivityAt,
      executionStatus: "idle",
    })
    .onConflictDoUpdate({
      target: migrationJuniorConversations.conversationId,
      set: {
        parentConversationId: sql3`coalesce(${migrationJuniorConversations.parentConversationId}, excluded.parent_conversation_id)`,
        createdAt: sql3`least(${migrationJuniorConversations.createdAt}, excluded.created_at)`,
        lastActivityAt: sql3`greatest(${migrationJuniorConversations.lastActivityAt}, excluded.last_activity_at)`,
        updatedAt: sql3`greatest(${migrationJuniorConversations.updatedAt}, excluded.updated_at)`,
      },
    });
}

// packages/junior/src/chat/conversations/legacy-import.ts
var legacyVisibleMessageSchema = z4.object({
  id: z4.string(),
  role: z4.enum(["user", "assistant", "system"]),
  text: z4.string(),
  createdAtMs: z4.number().finite(),
  author: z4.object({}).passthrough().optional(),
  meta: z4.object({}).passthrough().optional(),
});
var legacyCompactionSchema = z4.object({
  coveredMessageIds: z4.array(z4.string()),
  createdAtMs: z4.number().finite(),
  id: z4.string(),
  summary: z4.string(),
});
var legacyThreadStateSnapshotSchema = z4.object({
  conversation: z4
    .object({
      compactions: z4.array(legacyCompactionSchema).optional(),
      messages: z4.array(legacyVisibleMessageSchema).optional(),
      stats: z4
        .object({ updatedAtMs: z4.number().finite().optional() })
        .passthrough()
        .optional(),
    })
    .passthrough()
    .optional(),
});
async function loadThreadStateSnapshot(conversationId) {
  const stateAdapter = getStateAdapter();
  await stateAdapter.connect();
  const raw = await stateAdapter.get(`thread-state:${conversationId}`);
  if (!raw) {
    return { compactions: [], messages: [] };
  }
  const conversation = legacyThreadStateSnapshotSchema.parse(raw).conversation;
  return {
    compactions: conversation?.compactions ?? [],
    messages: conversation?.messages ?? [],
    ...(conversation?.stats?.updatedAtMs !== void 0
      ? { lastActivityAtMs: conversation.stats.updatedAtMs }
      : {}),
  };
}
function intrinsicTimestamps(entries, visible, compactions) {
  const candidates = [];
  const pushMessageTs = (message) => {
    const timestamp = message.timestamp;
    if (typeof timestamp === "number") {
      candidates.push(timestamp);
    }
  };
  for (const entry of entries) {
    if (entry.type === "pi_message") {
      pushMessageTs(entry.message);
    } else if (entry.type === "projection_reset") {
      entry.messages.forEach(pushMessageTs);
    } else if ("createdAtMs" in entry) {
      candidates.push(entry.createdAtMs);
    }
  }
  for (const message of visible) {
    candidates.push(message.createdAtMs);
  }
  for (const compaction of compactions) {
    candidates.push(compaction.createdAtMs);
  }
  return candidates;
}
async function importConversationFromLegacy(conversationId, deps) {
  const stepStore = createSqlAgentStepStore(deps.executor);
  const existing = await stepStore.loadCurrentEpoch(conversationId);
  if (existing.length > 0) {
    return { imported: false };
  }
  const entries = deps.sessionLogStore
    ? await deps.sessionLogStore.read({ conversationId })
    : await decodeMigrationSessionLogEntry({ conversationId });
  const snapshot = deps.loadVisibleMessages
    ? {
        compactions: deps.legacyCompactions ?? [],
        messages: await deps.loadVisibleMessages(conversationId),
      }
    : await loadThreadStateSnapshot(conversationId);
  const { compactions, messages: visible } = snapshot;
  if (
    entries.length === 0 &&
    visible.length === 0 &&
    compactions.length === 0
  ) {
    return { imported: false };
  }
  const hasAdvisor = entries.some((entry) => entry.type === "subagent_started");
  const advisorMessages = hasAdvisor
    ? await (
        deps.advisorSessionStore ?? createMigrationLegacyAdvisorSessionReader()
      ).load(conversationId)
    : [];
  const intrinsic = intrinsicTimestamps(entries, visible, compactions);
  for (const message of advisorMessages) {
    const timestamp = message.timestamp;
    if (typeof timestamp === "number") {
      intrinsic.push(timestamp);
    }
  }
  const fallbackCreatedAtMs =
    deps.conversationRecord?.createdAtMs ??
    (intrinsic.length > 0 ? Math.min(...intrinsic) : void 0) ??
    0;
  const lastActivityAtMs = Math.max(
    fallbackCreatedAtMs,
    deps.conversationRecord?.lastActivityAtMs ?? 0,
    deps.legacyLastActivityAtMs ?? 0,
    intrinsic.length > 0 ? Math.max(...intrinsic) : 0,
  );
  const converted = convertLegacySessionLog({
    conversationId,
    entries,
    fallbackCreatedAtMs,
  });
  if (compactions.length > 0) {
    converted.steps.push({
      seq: converted.steps.length,
      contextEpoch: converted.steps.at(-1)?.contextEpoch ?? 0,
      entry: { type: "visible_context_compacted", compactions },
      createdAtMs: compactions.at(-1)?.createdAtMs ?? fallbackCreatedAtMs,
    });
  }
  if (converted.steps.length === 0 && visible.length > 0) {
    const existingMessages = new Map(
      (await deps.messageStore.list(conversationId)).map((message) => [
        message.messageId,
        message,
      ]),
    );
    const fullyImported = visible.every((message) => {
      const existingMessage = existingMessages.get(message.id);
      const projected = toMigrationStoredConversationMessage(message);
      return (
        existingMessage !== void 0 &&
        Object.entries(projected.meta ?? {}).every(([key, value]) =>
          isDeepStrictEqual(existingMessage.meta?.[key], value),
        ) &&
        (message.meta?.replied !== true ||
          existingMessage.repliedAtMs !== void 0)
      );
    });
    if (fullyImported) {
      await writeLegacyImport(deps.executor, {
        conversationId,
        fallbackCreatedAtMs,
        lastActivityAtMs,
        steps: [],
      });
      return { imported: false };
    }
  }
  let child;
  if (converted.advisorChildConversationId) {
    child = {
      conversationId: converted.advisorChildConversationId,
      steps: convertAdvisorMessages(advisorMessages, fallbackCreatedAtMs),
    };
  }
  const messages = visible.map((message) => ({
    ...toMigrationStoredConversationMessage(message),
    ...(message.meta?.replied ? { repliedAtMs: message.createdAtMs } : {}),
  }));
  const imported = await writeLegacyImport(deps.executor, {
    conversationId,
    fallbackCreatedAtMs,
    lastActivityAtMs,
    ...(messages.length > 0 ? { messages } : {}),
    steps: converted.steps,
    ...(child ? { child } : {}),
  });
  return { imported };
}

// ../../../../../../private/tmp/0008-entry.ts
import {
  createMigrationSqlConversationMessageStore,
  createMigrationStateConversationStore,
  decodeMigrationSessionLogEntry as decodeMigrationSessionLogEntry2,
} from "@sentry/junior/migration-helpers/v1";
import { z as z5 } from "zod";
var AGENT_SESSION_LOG_PREFIX = "junior:agent-session-log";
var HISTORY_BACKFILL_LIMIT = 1e4;
var legacyVisibleMessageSchema2 = z5.object({
  id: z5.string(),
  role: z5.enum(["user", "assistant", "system"]),
  text: z5.string(),
  createdAtMs: z5.number().finite(),
  author: z5.object({}).passthrough().optional(),
  meta: z5.object({}).passthrough().optional(),
});
var legacyCompactionSchema2 = z5.object({
  coveredMessageIds: z5.array(z5.string()),
  createdAtMs: z5.number().finite(),
  id: z5.string(),
  summary: z5.string(),
});
var legacyThreadStateSnapshotSchema2 = z5.object({
  conversation: z5
    .object({
      compactions: z5.array(legacyCompactionSchema2).optional(),
      messages: z5.array(legacyVisibleMessageSchema2).optional(),
    })
    .passthrough()
    .optional(),
});
/** Import retained legacy session history and visible messages into SQL. */
async function migrateConversationHistoryToSql(context, options = {}) {
  const source = createMigrationStateConversationStore(context.stateAdapter);
  const executor = options.executor;
  const sessionLogStore = options.sessionLogStore ?? {
    read: async ({ conversationId }) => {
      const entries = await context.stateAdapter.get(
        `${AGENT_SESSION_LOG_PREFIX}:${conversationId}`,
      );
      return Array.isArray(entries)
        ? entries.map(decodeMigrationSessionLogEntry2)
        : [];
    },
    append: async () => {},
  };
  const limit = Math.max(1, options.batchSize ?? HISTORY_BACKFILL_LIMIT);
  const messageStore = createMigrationSqlConversationMessageStore(executor);
  const conversations = await source.listByActivity({ limit });
  let migrated = 0;
  let existing = 0;
  for (const conversation of conversations) {
    const raw = options.loadVisibleMessages
      ? void 0
      : await context.stateAdapter.get(
          `thread-state:${conversation.conversationId}`,
        );
    const stored = raw
      ? legacyThreadStateSnapshotSchema2.parse(raw).conversation
      : void 0;
    const result = await importConversationFromLegacy(
      conversation.conversationId,
      {
        executor,
        messageStore,
        conversationRecord: conversation,
        sessionLogStore,
        ...(options.advisorSessionStore
          ? { advisorSessionStore: options.advisorSessionStore }
          : {}),
        loadVisibleMessages:
          options.loadVisibleMessages ?? (async () => stored?.messages ?? []),
        legacyCompactions:
          options.legacyCompactions ?? stored?.compactions ?? [],
      },
    );
    if (result.imported) migrated += 1;
    else existing += 1;
  }
  return { existing, migrated, missing: 0, scanned: conversations.length };
}
var migration = {
  apiVersion: 1,
  async up(context) {
    return await migrateConversationHistoryToSql(
      { stateAdapter: context.state },
      { executor: context.database },
    );
  },
};
var entry_default = migration;
export { entry_default as default, migrateConversationHistoryToSql };
