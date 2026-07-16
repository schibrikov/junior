import type { MigrationStateV1, MigrationV1 } from "@sentry/junior-migrations";
import {
  addAgentTurnUsage,
  createMigrationSqlStore,
  createMigrationStateConversationStore,
  listMigrationTurnSessionSummaries,
} from "@sentry/junior/migration-helpers/v1";

const CONVERSATION_BACKFILL_LIMIT = 10_000;

type MigrationResult = {
  existing: number;
  migrated: number;
  missing: number;
  scanned: number;
};

type ConversationTarget = Pick<
  ReturnType<typeof createMigrationSqlStore>,
  "backfillConversation" | "listByActivity"
>;

/** Backfill retained state conversations and turn metrics into SQL. */
export async function migrateConversationsToSql(
  context: {
    io?: { info(message: string): void };
    stateAdapter: MigrationStateV1;
  },
  options: { batchSize?: number; target: ConversationTarget },
): Promise<MigrationResult> {
  const source = createMigrationStateConversationStore(context.stateAdapter);
  const target = options.target;
  const limit = Math.max(1, options.batchSize ?? CONVERSATION_BACKFILL_LIMIT);
  const [stateConversations, sqlConversations] = await Promise.all([
    source.listByActivity({ limit }),
    target.listByActivity({ limit }),
  ]);
  const byId = new Map(
    sqlConversations.map((conversation) => [
      conversation.conversationId,
      conversation,
    ]),
  );
  for (const conversation of stateConversations) {
    const existing = byId.get(conversation.conversationId);
    const existingExecutionAt =
      existing?.execution.updatedAtMs ?? existing?.updatedAtMs ?? 0;
    const stateExecutionAt =
      conversation.execution.updatedAtMs ?? conversation.updatedAtMs;
    if (!existing || stateExecutionAt >= existingExecutionAt) {
      byId.set(conversation.conversationId, conversation);
    }
  }
  const conversations = [...byId.values()]
    .sort(
      (left, right) =>
        right.lastActivityAtMs - left.lastActivityAtMs ||
        left.conversationId.localeCompare(right.conversationId),
    )
    .slice(0, limit);
  const summaries = await listMigrationTurnSessionSummaries(
    context.stateAdapter,
    conversations.map((conversation) => conversation.conversationId),
  );
  for (const conversation of conversations) {
    const conversationSummaries =
      summaries.get(conversation.conversationId) ?? [];
    const executionSummary = conversation.execution.runId
      ? conversationSummaries.find(
          (summary) => summary.sessionId === conversation.execution.runId,
        )
      : undefined;
    await target.backfillConversation(
      conversation,
      conversationSummaries.length > 0
        ? {
            durationMs: conversationSummaries.reduce(
              (total, summary) => total + summary.cumulativeDurationMs,
              0,
            ),
            usage: addAgentTurnUsage(
              ...conversationSummaries.map(
                (summary) => summary.cumulativeUsage,
              ),
            ),
            executionDurationMs: executionSummary?.cumulativeDurationMs ?? 0,
            executionUsage: executionSummary?.cumulativeUsage,
          }
        : undefined,
    );
  }

  return {
    existing: 0,
    migrated: conversations.length,
    missing: 0,
    scanned: conversations.length,
  };
}

const migration = {
  apiVersion: 1,
  async up(context) {
    return await migrateConversationsToSql(
      { stateAdapter: context.state },
      { target: createMigrationSqlStore(context.database) },
    );
  },
} satisfies MigrationV1;

export default migration;
