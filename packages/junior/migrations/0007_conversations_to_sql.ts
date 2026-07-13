// @ts-nocheck -- frozen migration capsule; do not refactor against current Junior internals.
/* eslint-disable no-unused-vars */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) =>
  function __init() {
    return (fn && (res = (0, fn[__getOwnPropNames(fn)[0]])((fn = 0))), res);
  };
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc3) => {
  if ((from && typeof from === "object") || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, {
          get: () => from[key],
          enumerable:
            !(desc3 = __getOwnPropDesc(from, key)) || desc3.enumerable,
        });
  }
  return to;
};
var __reExport = (target, mod, secondTarget) => (
  __copyProps(target, mod, "default"),
  secondTarget && __copyProps(secondTarget, mod, "default")
);

// migration:config
function getChatConfig() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required");
  const configured = process.env.JUNIOR_DATABASE_DRIVER;
  const url = new URL(databaseUrl);
  const driver =
    configured === "postgres" || configured === "neon"
      ? configured
      : url.hostname === "localhost" || url.hostname === "127.0.0.1"
        ? "postgres"
        : "neon";
  return {
    bot: { modelContextWindowTokens: void 0 },
    sql: { databaseUrl, driver },
    state: {
      keyPrefix: process.env.JUNIOR_STATE_KEY_PREFIX?.trim() || void 0,
      adapter: process.env.REDIS_URL ? "redis" : "memory",
      redisUrl: process.env.REDIS_URL,
    },
  };
}
var init_config = __esm({
  "migration:config"() {
    "use strict";
  },
});

// packages/junior/src/chat/slack/timestamp.ts
import { z } from "zod";
var slackMessageTsSchema;
var init_timestamp = __esm({
  "packages/junior/src/chat/slack/timestamp.ts"() {
    "use strict";
    slackMessageTsSchema = z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d+)?$/)
      .brand();
  },
});

// packages/junior/src/chat/slack/ids.ts
import { z as z2 } from "zod";
function parseSlackTeamId(value) {
  if (typeof value !== "string") return void 0;
  const parsed = slackTeamIdSchema.safeParse(value.trim());
  return parsed.success ? parsed.data : void 0;
}
var slackChannelIdSchema, slackTeamIdSchema, slackUserIdSchema;
var init_ids = __esm({
  "packages/junior/src/chat/slack/ids.ts"() {
    "use strict";
    init_timestamp();
    slackChannelIdSchema = z2
      .string()
      .regex(/^[CDG][A-Z0-9]+$/)
      .brand();
    slackTeamIdSchema = z2
      .string()
      .regex(/^T[A-Z0-9]+$/)
      .brand();
    slackUserIdSchema = z2
      .string()
      .regex(/^[UW][A-Z0-9]+$/)
      .brand();
  },
});

// packages/junior/src/chat/destination.ts
import { destinationSchema } from "@sentry/junior-plugin-api";
function parseDestination(value) {
  const parsed = destinationSchema.safeParse(value);
  return parsed.success ? parsed.data : void 0;
}
function sameDestination(left, right) {
  if (left.platform !== right.platform) {
    return false;
  }
  if (left.platform === "local" && right.platform === "local") {
    return left.conversationId === right.conversationId;
  }
  if (left.platform === "slack" && right.platform === "slack") {
    return left.teamId === right.teamId && left.channelId === right.channelId;
  }
  return false;
}
var init_destination = __esm({
  "packages/junior/src/chat/destination.ts"() {
    "use strict";
    init_ids();
  },
});

// packages/junior/src/db/schema/timestamps.ts
import { timestamp } from "drizzle-orm/pg-core";
var timestamptz;
var init_timestamps = __esm({
  "packages/junior/src/db/schema/timestamps.ts"() {
    "use strict";
    timestamptz = (name) => timestamp(name, { withTimezone: true });
  },
});

// packages/junior/src/db/schema/destinations.ts
import { index, jsonb, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { z as z3 } from "zod";
var juniorDestinationKindSchema, juniorDestinations;
var init_destinations = __esm({
  "packages/junior/src/db/schema/destinations.ts"() {
    "use strict";
    init_timestamps();
    juniorDestinationKindSchema = z3.enum([
      "channel",
      "dm",
      "group",
      "local_conversation",
      "thread",
      "web_session",
    ]);
    juniorDestinations = pgTable(
      "junior_destinations",
      {
        id: text("id").primaryKey(),
        provider: text("provider").notNull(),
        providerTenantId: text("provider_tenant_id").notNull().default(""),
        providerDestinationId: text("provider_destination_id").notNull(),
        kind: text("kind").$type().notNull(),
        parentDestinationId: text("parent_destination_id"),
        displayName: text("display_name"),
        visibility: text("visibility").$type().notNull().default("unknown"),
        metadata: jsonb("metadata_json"),
        createdAt: timestamptz("created_at").notNull(),
        updatedAt: timestamptz("updated_at").notNull(),
      },
      (table) => [
        uniqueIndex("junior_destinations_provider_destination_uidx").on(
          table.provider,
          table.providerTenantId,
          table.providerDestinationId,
        ),
        index("junior_destinations_provider_kind_idx").on(
          table.provider,
          table.kind,
        ),
      ],
    );
  },
});

// packages/junior/src/db/schema/users.ts
import {
  text as text2,
  pgTable as pgTable2,
  uniqueIndex as uniqueIndex2,
} from "drizzle-orm/pg-core";
var juniorUsers;
var init_users = __esm({
  "packages/junior/src/db/schema/users.ts"() {
    "use strict";
    init_timestamps();
    juniorUsers = pgTable2(
      "junior_users",
      {
        id: text2("id").primaryKey(),
        primaryEmail: text2("primary_email").notNull(),
        primaryEmailNormalized: text2("primary_email_normalized").notNull(),
        displayName: text2("display_name"),
        createdAt: timestamptz("created_at").notNull(),
        updatedAt: timestamptz("updated_at").notNull(),
      },
      (table) => [
        uniqueIndex2("junior_users_primary_email_normalized_uidx").on(
          table.primaryEmailNormalized,
        ),
      ],
    );
  },
});

// packages/junior/src/db/schema/identities.ts
import { sql } from "drizzle-orm";
import {
  boolean,
  index as index2,
  jsonb as jsonb2,
  pgTable as pgTable3,
  text as text3,
  uniqueIndex as uniqueIndex3,
} from "drizzle-orm/pg-core";
var juniorIdentities;
var init_identities = __esm({
  "packages/junior/src/db/schema/identities.ts"() {
    "use strict";
    init_timestamps();
    init_users();
    juniorIdentities = pgTable3(
      "junior_identities",
      {
        id: text3("id").primaryKey(),
        kind: text3("kind").$type().notNull(),
        provider: text3("provider").notNull(),
        providerTenantId: text3("provider_tenant_id").notNull().default(""),
        providerSubjectId: text3("provider_subject_id").notNull(),
        displayName: text3("display_name"),
        handle: text3("handle"),
        email: text3("email"),
        avatarUrl: text3("avatar_url"),
        metadata: jsonb2("metadata_json"),
        createdAt: timestamptz("created_at").notNull(),
        updatedAt: timestamptz("updated_at").notNull(),
        userId: text3("user_id").references(() => juniorUsers.id),
        emailNormalized: text3("email_normalized"),
        emailVerified: boolean("email_verified").notNull().default(false),
      },
      (table) => [
        uniqueIndex3("junior_identities_provider_subject_uidx").on(
          table.provider,
          table.providerTenantId,
          table.providerSubjectId,
        ),
        index2("junior_identities_user_idx").on(table.userId),
        index2("junior_identities_verified_email_idx")
          .on(table.emailNormalized)
          .where(
            sql`${table.emailVerified} = true AND ${table.emailNormalized} IS NOT NULL`,
          ),
        index2("junior_identities_kind_provider_idx").on(
          table.kind,
          table.provider,
        ),
      ],
    );
  },
});

// packages/junior/src/db/schema/conversations.ts
import { sql as sql2 } from "drizzle-orm";
import {
  index as index3,
  integer,
  jsonb as jsonb3,
  pgTable as pgTable4,
  text as text4,
} from "drizzle-orm/pg-core";
var juniorConversations;
var init_conversations = __esm({
  "packages/junior/src/db/schema/conversations.ts"() {
    "use strict";
    init_destinations();
    init_identities();
    init_timestamps();
    juniorConversations = pgTable4(
      "junior_conversations",
      {
        conversationId: text4("conversation_id").primaryKey(),
        schemaVersion: integer("schema_version").notNull().default(1),
        source: text4("source").$type(),
        originType: text4("origin_type"),
        originId: text4("origin_id"),
        originRunId: text4("origin_run_id"),
        destinationId: text4("destination_id").references(
          () => juniorDestinations.id,
        ),
        destination: jsonb3("destination_json").$type(),
        actorIdentityId: text4("actor_identity_id").references(
          () => juniorIdentities.id,
        ),
        creatorIdentityId: text4("creator_identity_id").references(
          () => juniorIdentities.id,
        ),
        credentialSubjectIdentityId: text4(
          "credential_subject_identity_id",
        ).references(() => juniorIdentities.id),
        actor: jsonb3("actor_json").$type(),
        channelName: text4("channel_name"),
        title: text4("title"),
        createdAt: timestamptz("created_at").notNull(),
        lastActivityAt: timestamptz("last_activity_at").notNull(),
        updatedAt: timestamptz("updated_at").notNull(),
        executionUpdatedAt: timestamptz("execution_updated_at"),
        executionStatus: text4("execution_status").$type().notNull(),
        runId: text4("run_id"),
        lastCheckpointAt: timestamptz("last_checkpoint_at"),
        lastEnqueuedAt: timestamptz("last_enqueued_at"),
        // Subagent runs are child conversations; top-level listings filter
        // parent_conversation_id IS NULL. Historical advisor children use this too.
        parentConversationId: text4("parent_conversation_id").references(
          () => juniorConversations.conversationId,
        ),
        transcriptPurgedAt: timestamptz("transcript_purged_at"),
        durationMs: integer("duration_ms").notNull().default(0),
        usage: jsonb3("usage_json").$type(),
        executionDurationMs: integer("execution_duration_ms")
          .notNull()
          .default(0),
        executionUsage: jsonb3("execution_usage_json").$type(),
        metricRunId: text4("metric_run_id"),
      },
      (table) => [
        index3("junior_conversations_last_activity_idx").on(
          table.lastActivityAt.desc(),
          table.conversationId,
        ),
        index3("junior_conversations_active_idx")
          .using(
            "btree",
            sql2`coalesce(${table.executionUpdatedAt}, ${table.updatedAt})`,
            table.conversationId,
          )
          .where(sql2`${table.executionStatus} <> 'idle'`),
        index3("junior_conversations_destination_activity_idx").on(
          table.destinationId,
          table.lastActivityAt.desc(),
        ),
        index3("junior_conversations_actor_activity_idx").on(
          table.actorIdentityId,
          table.lastActivityAt.desc(),
        ),
        index3("junior_conversations_origin_idx").on(
          table.originType,
          table.originId,
          table.lastActivityAt.desc(),
        ),
        index3("junior_conversations_parent_idx").on(
          table.parentConversationId,
        ),
      ],
    );
  },
});

// packages/junior/src/db/schema/agent-steps.ts
import {
  index as index4,
  integer as integer2,
  jsonb as jsonb4,
  pgTable as pgTable5,
  primaryKey,
  text as text5,
} from "drizzle-orm/pg-core";
var juniorAgentSteps;
var init_agent_steps = __esm({
  "packages/junior/src/db/schema/agent-steps.ts"() {
    "use strict";
    init_conversations();
    init_timestamps();
    juniorAgentSteps = pgTable5(
      "junior_agent_steps",
      {
        conversationId: text5("conversation_id")
          .notNull()
          .references(() => juniorConversations.conversationId),
        seq: integer2("seq").notNull(),
        contextEpoch: integer2("context_epoch").notNull(),
        type: text5("type").notNull(),
        role: text5("role"),
        payload: jsonb4("payload").$type().notNull(),
        createdAt: timestamptz("created_at").notNull(),
      },
      (table) => [
        primaryKey({ columns: [table.conversationId, table.seq] }),
        index4("junior_agent_steps_epoch_idx").on(
          table.conversationId,
          table.contextEpoch,
          table.seq,
        ),
      ],
    );
  },
});

// packages/junior/src/db/schema/conversation-messages.ts
import { sql as sql3 } from "drizzle-orm";
import {
  index as index5,
  jsonb as jsonb5,
  pgTable as pgTable6,
  primaryKey as primaryKey2,
  text as text6,
} from "drizzle-orm/pg-core";
var juniorConversationMessages;
var init_conversation_messages = __esm({
  "packages/junior/src/db/schema/conversation-messages.ts"() {
    "use strict";
    init_conversations();
    init_identities();
    init_timestamps();
    juniorConversationMessages = pgTable6(
      "junior_conversation_messages",
      {
        conversationId: text6("conversation_id")
          .notNull()
          .references(() => juniorConversations.conversationId),
        messageId: text6("message_id").notNull(),
        role: text6("role").$type().notNull(),
        authorIdentityId: text6("author_identity_id").references(
          () => juniorIdentities.id,
        ),
        text: text6("text").notNull(),
        meta: jsonb5("meta").$type(),
        repliedAt: timestamptz("replied_at"),
        createdAt: timestamptz("created_at").notNull(),
      },
      (table) => [
        primaryKey2({ columns: [table.conversationId, table.messageId] }),
        index5("junior_conversation_messages_activity_idx").on(
          table.conversationId,
          table.createdAt,
        ),
        index5("junior_conversation_messages_search_idx").using(
          "gin",
          sql3`to_tsvector('english', ${table.text})`,
        ),
      ],
    );
  },
});

// packages/junior/src/db/schema.ts
var juniorSqlSchema;
var init_schema = __esm({
  "packages/junior/src/db/schema.ts"() {
    "use strict";
    init_agent_steps();
    init_conversation_messages();
    init_conversations();
    init_destinations();
    init_identities();
    init_users();
    juniorSqlSchema = {
      juniorAgentSteps,
      juniorConversationMessages,
      juniorConversations,
      juniorDestinations,
      juniorIdentities,
      juniorUsers,
    };
  },
});

// packages/junior/src/chat/identities/identity.ts
function normalizeIdentityEmail(email) {
  const normalized = email?.trim().toLowerCase();
  return normalized || void 0;
}
var init_identity = __esm({
  "packages/junior/src/chat/identities/identity.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/identities/sql.ts
import { randomUUID } from "node:crypto";
import { and, eq, sql as sql4 } from "drizzle-orm";
function dateFromMs(ms) {
  return new Date(ms);
}
function tenantId(value) {
  return value ?? "";
}
async function upsertUser(executor, args) {
  const rows = await executor
    .db()
    .insert(juniorUsers)
    .values({
      id: randomUUID(),
      primaryEmail: args.email,
      primaryEmailNormalized: args.emailNormalized,
      displayName: args.displayName ?? null,
      createdAt: dateFromMs(args.nowMs),
      updatedAt: dateFromMs(args.nowMs),
    })
    .onConflictDoUpdate({
      target: juniorUsers.primaryEmailNormalized,
      set: {
        displayName: sql4`coalesce(${juniorUsers.displayName}, excluded.display_name)`,
        updatedAt: sql4`excluded.updated_at`,
      },
    })
    .returning({ id: juniorUsers.id });
  const id = rows[0]?.id;
  if (!id) {
    throw new Error("User identity upsert returned no row");
  }
  return id;
}
async function existingIdentity(executor, identity) {
  const rows = await executor
    .db()
    .select()
    .from(juniorIdentities)
    .where(
      and(
        eq(juniorIdentities.provider, identity.provider),
        eq(
          juniorIdentities.providerTenantId,
          tenantId(identity.providerTenantId),
        ),
        eq(juniorIdentities.providerSubjectId, identity.providerSubjectId),
      ),
    );
  return rows[0];
}
async function upsertIdentity(executor, identity, nowMs = Date.now()) {
  const emailNormalized = normalizeIdentityEmail(identity.email);
  const email = emailNormalized
    ? identity.email?.trim() || emailNormalized
    : void 0;
  const existing = await existingIdentity(executor, identity);
  const userEmailNormalized =
    existing?.emailVerified && existing.emailNormalized
      ? existing.emailNormalized
      : identity.emailVerified
        ? emailNormalized
        : void 0;
  const userEmail =
    existing?.emailVerified && existing.email
      ? existing.email
      : (email ?? userEmailNormalized);
  const verifiedUserId =
    identity.kind === "user" && userEmailNormalized
      ? await upsertUser(executor, {
          email: userEmail ?? userEmailNormalized,
          emailNormalized: userEmailNormalized,
          nowMs,
          ...(existing?.displayName || identity.displayName
            ? { displayName: existing?.displayName ?? identity.displayName }
            : {}),
        })
      : void 0;
  if (
    existing?.userId &&
    verifiedUserId &&
    existing.userId !== verifiedUserId
  ) {
    throw new Error("Identity verified email conflicts with linked user");
  }
  const userId = existing?.userId ?? verifiedUserId;
  const rows = await executor
    .db()
    .insert(juniorIdentities)
    .values({
      id: randomUUID(),
      userId: userId ?? null,
      kind: identity.kind,
      provider: identity.provider,
      providerTenantId: tenantId(identity.providerTenantId),
      providerSubjectId: identity.providerSubjectId,
      displayName: identity.displayName ?? null,
      handle: identity.handle ?? null,
      email: email ?? null,
      emailNormalized: emailNormalized ?? null,
      emailVerified: Boolean(identity.emailVerified && emailNormalized),
      avatarUrl: null,
      metadata: identity.metadata ?? null,
      createdAt: dateFromMs(nowMs),
      updatedAt: dateFromMs(nowMs),
    })
    .onConflictDoUpdate({
      target: [
        juniorIdentities.provider,
        juniorIdentities.providerTenantId,
        juniorIdentities.providerSubjectId,
      ],
      set: {
        kind: sql4`excluded.kind`,
        userId: sql4`coalesce(${juniorIdentities.userId}, excluded.user_id)`,
        displayName: sql4`coalesce(${juniorIdentities.displayName}, excluded.display_name)`,
        handle: sql4`coalesce(${juniorIdentities.handle}, excluded.handle)`,
        email: sql4`case when ${juniorIdentities.emailVerified} then coalesce(${juniorIdentities.email}, excluded.email) when excluded.email_verified then excluded.email else coalesce(${juniorIdentities.email}, excluded.email) end`,
        emailNormalized: sql4`case when ${juniorIdentities.emailVerified} then coalesce(${juniorIdentities.emailNormalized}, excluded.email_normalized) when excluded.email_verified then excluded.email_normalized else coalesce(${juniorIdentities.emailNormalized}, excluded.email_normalized) end`,
        emailVerified: sql4`${juniorIdentities.emailVerified} OR excluded.email_verified`,
        avatarUrl: sql4`coalesce(${juniorIdentities.avatarUrl}, excluded.avatar_url)`,
        metadata: sql4`coalesce(${juniorIdentities.metadata}, excluded.metadata_json)`,
        updatedAt: sql4`excluded.updated_at`,
      },
    })
    .returning({
      id: juniorIdentities.id,
      userId: juniorIdentities.userId,
    });
  const row = rows[0];
  if (!row) {
    throw new Error("Identity upsert returned no row");
  }
  return {
    id: row.id,
    ...(row.userId ? { userId: row.userId } : {}),
  };
}
var init_sql = __esm({
  "packages/junior/src/chat/identities/sql.ts"() {
    "use strict";
    init_schema();
    init_identity();
  },
});

// packages/junior/src/chat/conversations/sql/store.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import {
  and as and2,
  asc,
  desc,
  eq as eq2,
  isNull,
  sql as sql5,
} from "drizzle-orm";
function now() {
  return Date.now();
}
function dateFromMs2(ms) {
  return new Date(ms);
}
function msFromDate(value) {
  if (value === null || value === void 0) {
    return void 0;
  }
  const date = value instanceof Date ? value : new Date(value);
  return date.getTime();
}
function requiredMsFromDate(value) {
  const ms = msFromDate(value);
  if (typeof ms !== "number" || Number.isNaN(ms)) {
    throw new Error("Conversation record timestamp is invalid");
  }
  return ms;
}
function tenantId2(value) {
  return value ?? "";
}
function sourceFromValue(value) {
  if (
    value === "api" ||
    value === "internal" ||
    value === "local" ||
    value === "plugin" ||
    value === "resource_event" ||
    value === "scheduler" ||
    value === "slack"
  ) {
    return value;
  }
  return void 0;
}
function identityFromActor(actor) {
  if (!actor?.slackUserId) {
    return void 0;
  }
  return {
    kind: "user",
    provider: "slack",
    providerTenantId: actor.teamId,
    providerSubjectId: actor.slackUserId,
    ...(actor.fullName ? { displayName: actor.fullName } : {}),
    ...(actor.slackUserName ? { handle: actor.slackUserName } : {}),
    ...(actor.email ? { email: actor.email, emailVerified: true } : {}),
    metadata: { platform: "slack" },
  };
}
function systemIdentityFromSource(source) {
  if (source === "scheduler") {
    return {
      kind: "system",
      provider: "junior",
      providerSubjectId: "scheduler",
      displayName: "Junior Scheduler",
    };
  }
  if (source === "local") {
    return {
      kind: "system",
      provider: "junior",
      providerSubjectId: "local-cli",
      displayName: "Local CLI",
    };
  }
  if (source === "resource_event") {
    return {
      kind: "system",
      provider: "junior",
      providerSubjectId: "resource-event",
      displayName: "Resource Event",
    };
  }
  return void 0;
}
function actorIdentityForConversation(conversation) {
  return (
    identityFromActor(conversation.actor) ??
    systemIdentityFromSource(conversation.source)
  );
}
function originTypeFromSource(source) {
  return source;
}
function localWorkspaceFromConversationId(conversationId) {
  const match = /^local:([^:]+):/.exec(conversationId);
  return match?.[1];
}
function destinationUpsertFromDestination(args) {
  const { destination } = args;
  if (!destination) {
    return void 0;
  }
  if (destination.platform === "slack") {
    const channelId = destination.channelId;
    const channelKind = channelId.startsWith("D")
      ? "dm"
      : channelId.startsWith("G")
        ? "group"
        : "channel";
    return {
      kind: channelKind,
      provider: "slack",
      providerTenantId: destination.teamId,
      providerDestinationId: channelId,
      refreshVisibility: args.visibility !== void 0,
      visibility: args.visibility ?? "private",
      ...(args.channelName ? { displayName: args.channelName } : {}),
      metadata: { platform: "slack" },
    };
  }
  return {
    kind: "local_conversation",
    provider: "local",
    providerTenantId:
      localWorkspaceFromConversationId(destination.conversationId) ??
      localWorkspaceFromConversationId(args.conversationId ?? ""),
    providerDestinationId: destination.conversationId,
    refreshVisibility: true,
    visibility: "direct",
    metadata: { platform: "local" },
  };
}
function executionStatusFromValue(value) {
  if (
    value === "awaiting_resume" ||
    value === "failed" ||
    value === "idle" ||
    value === "pending" ||
    value === "running"
  ) {
    return value;
  }
  throw new Error("Conversation record execution status is invalid");
}
function privacyFromRow(row) {
  if (row.destination === null) {
    return void 0;
  }
  return row.destination.visibility === "public" ? "public" : "private";
}
function actorFromIdentityRow(identity) {
  if (!identity) {
    return void 0;
  }
  if (identity.provider !== "slack") {
    return void 0;
  }
  return {
    ...(identity.emailNormalized
      ? { email: identity.emailNormalized }
      : identity.email
        ? { email: identity.email }
        : {}),
    ...(identity.displayName ? { fullName: identity.displayName } : {}),
    platform: "slack",
    slackUserId: identity.providerSubjectId,
    ...(identity.handle ? { slackUserName: identity.handle } : {}),
    ...(identity.providerTenantId ? { teamId: identity.providerTenantId } : {}),
  };
}
function destinationFromRow(destination) {
  const value =
    destination?.provider === "slack"
      ? {
          platform: "slack",
          teamId: destination.providerTenantId,
          channelId: destination.providerDestinationId,
        }
      : destination?.provider === "local"
        ? {
            platform: "local",
            conversationId: destination.providerDestinationId,
          }
        : void 0;
  return parseDestination(value);
}
function conversationFromRow(readRow) {
  const row = readRow.conversation;
  const visibility = privacyFromRow(readRow);
  if (row.schemaVersion !== 1) {
    throw new Error("Conversation record schema version is invalid");
  }
  if (row.destination !== null && readRow.destination === null) {
    throw new Error("Conversation legacy destination is not migrated");
  }
  if (row.actor !== null && readRow.actorIdentity === null) {
    throw new Error("Conversation legacy actor is not migrated");
  }
  const destination = destinationFromRow(readRow.destination);
  const actor = actorFromIdentityRow(readRow.actorIdentity);
  if (readRow.destination !== null && !destination) {
    throw new Error("Conversation record destination is invalid");
  }
  const source =
    row.source === void 0 || row.source === null
      ? void 0
      : sourceFromValue(row.source);
  if (row.source !== void 0 && row.source !== null && !source) {
    throw new Error("Conversation record source is invalid");
  }
  const execution = {
    status: executionStatusFromValue(row.executionStatus),
    lastCheckpointAtMs: msFromDate(row.lastCheckpointAt),
    lastEnqueuedAtMs: msFromDate(row.lastEnqueuedAt),
    ...(row.runId ? { runId: row.runId } : {}),
    updatedAtMs:
      msFromDate(row.executionUpdatedAt) ?? requiredMsFromDate(row.updatedAt),
  };
  return {
    schemaVersion: 1,
    conversationId: row.conversationId,
    createdAtMs: requiredMsFromDate(row.createdAt),
    lastActivityAtMs: requiredMsFromDate(row.lastActivityAt),
    updatedAtMs: requiredMsFromDate(row.updatedAt),
    execution,
    ...(destination ? { destination } : {}),
    ...(actor ? { actor } : {}),
    ...(row.channelName ? { channelName: row.channelName } : {}),
    ...(source ? { source } : {}),
    ...(row.title ? { title: row.title } : {}),
    ...(msFromDate(row.transcriptPurgedAt) !== void 0
      ? { transcriptPurgedAtMs: msFromDate(row.transcriptPurgedAt) }
      : {}),
    ...(visibility ? { visibility } : {}),
  };
}
function emptyConversation(args) {
  return {
    schemaVersion: 1,
    conversationId: args.conversationId,
    createdAtMs: args.nowMs,
    lastActivityAtMs: args.nowMs,
    updatedAtMs: args.nowMs,
    ...(args.destination ? { destination: args.destination } : {}),
    ...(args.source ? { source: args.source } : {}),
    execution: {
      status: "idle",
      updatedAtMs: args.nowMs,
    },
  };
}
function assertSameConversationDestination(args) {
  if (!args.current || sameDestination(args.current, args.next)) {
    return;
  }
  throw new Error(
    `Conversation destination changed for ${args.conversationId}`,
  );
}
function mergeActor(current, next) {
  if (!current) {
    return next;
  }
  if (!next) {
    return current;
  }
  if (
    current.slackUserId &&
    next.slackUserId &&
    current.slackUserId !== next.slackUserId
  ) {
    return current;
  }
  return {
    ...current,
    ...((current.email ?? next.email)
      ? { email: current.email ?? next.email }
      : {}),
    ...((current.fullName ?? next.fullName)
      ? { fullName: current.fullName ?? next.fullName }
      : {}),
    ...((current.platform ?? next.platform)
      ? { platform: current.platform ?? next.platform }
      : {}),
    ...((current.slackUserId ?? next.slackUserId)
      ? { slackUserId: current.slackUserId ?? next.slackUserId }
      : {}),
    ...((current.slackUserName ?? next.slackUserName)
      ? { slackUserName: current.slackUserName ?? next.slackUserName }
      : {}),
    ...((current.teamId ?? next.teamId)
      ? { teamId: current.teamId ?? next.teamId }
      : {}),
  };
}
function tokenTotal(usage) {
  if (!usage) return 0;
  if (usage.totalTokens !== void 0) return usage.totalTokens;
  return (
    (usage.inputTokens ?? 0) +
    (usage.outputTokens ?? 0) +
    (usage.cachedInputTokens ?? 0) +
    (usage.cacheCreationTokens ?? 0)
  );
}
function updateConversationUsage(args) {
  const usage = {
    totalTokens:
      tokenTotal(args.current) -
      tokenTotal(args.previousExecution) +
      tokenTotal(args.nextExecution),
  };
  if (
    args.current?.reasoningTokens !== void 0 ||
    args.previousExecution?.reasoningTokens !== void 0 ||
    args.nextExecution.reasoningTokens !== void 0
  ) {
    usage.reasoningTokens =
      (args.current?.reasoningTokens ?? 0) -
      (args.previousExecution?.reasoningTokens ?? 0) +
      (args.nextExecution.reasoningTokens ?? 0);
  }
  const costFields = ["input", "output", "cacheRead", "cacheWrite", "total"];
  const cost = {};
  for (const field of costFields) {
    if (
      args.current?.cost?.[field] === void 0 &&
      args.previousExecution?.cost?.[field] === void 0 &&
      args.nextExecution.cost?.[field] === void 0
    ) {
      continue;
    }
    cost[field] =
      Math.round(
        ((args.current?.cost?.[field] ?? 0) -
          (args.previousExecution?.cost?.[field] ?? 0) +
          (args.nextExecution.cost?.[field] ?? 0)) *
          1e12,
      ) / 1e12;
  }
  if (Object.keys(cost).length > 0) usage.cost = cost;
  return usage;
}
function createSqlStore(executor) {
  return new SqlStore(executor);
}
var CONVERSATION_MUTATION_LOCK_PREFIX, SqlStore;
var init_store = __esm({
  "packages/junior/src/chat/conversations/sql/store.ts"() {
    "use strict";
    init_destination();
    init_sql();
    init_schema();
    CONVERSATION_MUTATION_LOCK_PREFIX = "junior_conversation";
    SqlStore = class {
      constructor(executor) {
        this.executor = executor;
      }
      executor;
      async get(args) {
        const row = await this.readConversationRow(args.conversationId);
        if (!row) {
          return void 0;
        }
        return conversationFromRow(row);
      }
      async recordActivity(args) {
        const nowMs = args.nowMs ?? now();
        const activityAtMs = args.activityAtMs ?? nowMs;
        await this.withConversationMutation(args.conversationId, async () => {
          const existing = await this.get({
            conversationId: args.conversationId,
          });
          if (existing && args.destination) {
            assertSameConversationDestination({
              conversationId: args.conversationId,
              current: existing.destination,
              next: args.destination,
            });
          }
          const current =
            existing ??
            emptyConversation({
              conversationId: args.conversationId,
              destination: args.destination,
              nowMs,
              source: args.source,
            });
          const { visibility: _persisted, ...currentWithoutVisibility } =
            current;
          await this.upsertConversation({
            conversation: {
              ...currentWithoutVisibility,
              destination: current.destination ?? args.destination,
              source: current.source ?? args.source,
              channelName: current.channelName ?? args.channelName,
              actor: mergeActor(current.actor, args.actor),
              title: current.title ?? args.title,
              lastActivityAtMs: Math.max(
                current.lastActivityAtMs,
                activityAtMs,
              ),
              updatedAtMs: nowMs,
              execution: {
                ...current.execution,
                updatedAtMs: current.execution.updatedAtMs ?? nowMs,
              },
              ...(args.visibility ? { visibility: args.visibility } : {}),
            },
          });
        });
      }
      async recordExecution(args) {
        await this.withConversationMutation(args.conversationId, async () => {
          const existingRow = await this.readConversationRow(
            args.conversationId,
          );
          const existing = existingRow
            ? conversationFromRow(existingRow)
            : void 0;
          const incomingExecutionAt =
            args.execution.updatedAtMs ?? args.updatedAtMs;
          const existingExecutionAt =
            existing?.execution.updatedAtMs ?? existing?.updatedAtMs ?? 0;
          const incomingIsFresh = incomingExecutionAt >= existingExecutionAt;
          const metricRunId = existingRow?.conversation.metricRunId;
          const sameRun =
            Boolean(metricRunId) && metricRunId === args.execution.runId;
          const execution = incomingIsFresh
            ? args.execution
            : (existing?.execution ?? args.execution);
          await this.upsertConversation({
            conversation: {
              schemaVersion: 1,
              conversationId: args.conversationId,
              createdAtMs: args.createdAtMs,
              lastActivityAtMs: args.lastActivityAtMs,
              updatedAtMs: args.updatedAtMs,
              ...(args.channelName ? { channelName: args.channelName } : {}),
              ...(args.destination ? { destination: args.destination } : {}),
              ...(args.actor ? { actor: args.actor } : {}),
              ...(args.source ? { source: args.source } : {}),
              ...(args.title ? { title: args.title } : {}),
              ...(args.visibility ? { visibility: args.visibility } : {}),
              execution,
            },
          });
          if (incomingIsFresh && args.metrics) {
            const row = existingRow?.conversation;
            const usage = args.metrics.usage
              ? updateConversationUsage({
                  current: row?.usage ?? void 0,
                  previousExecution: sameRun
                    ? (row?.executionUsage ?? void 0)
                    : void 0,
                  nextExecution: args.metrics.usage,
                })
              : (row?.usage ?? void 0);
            await this.executor
              .db()
              .update(juniorConversations)
              .set({
                durationMs:
                  (row?.durationMs ?? 0) -
                  (sameRun ? (row?.executionDurationMs ?? 0) : 0) +
                  args.metrics.durationMs,
                usage: usage ?? null,
                metricRunId: args.execution.runId ?? null,
                executionDurationMs: args.metrics.durationMs,
                executionUsage:
                  args.metrics.usage ??
                  (sameRun ? (row?.executionUsage ?? null) : null),
              })
              .where(
                eq2(juniorConversations.conversationId, args.conversationId),
              );
          }
        });
      }
      async ensureChildConversation(args) {
        const at = dateFromMs2(args.nowMs ?? now());
        await this.executor
          .db()
          .insert(juniorConversations)
          .values({
            conversationId: args.parentConversationId,
            schemaVersion: 1,
            createdAt: at,
            lastActivityAt: at,
            updatedAt: at,
            executionStatus: "idle",
          })
          .onConflictDoNothing({ target: juniorConversations.conversationId });
        await this.executor
          .db()
          .insert(juniorConversations)
          .values({
            conversationId: args.conversationId,
            schemaVersion: 1,
            parentConversationId: args.parentConversationId,
            createdAt: at,
            lastActivityAt: at,
            updatedAt: at,
            executionStatus: "idle",
          })
          .onConflictDoUpdate({
            target: juniorConversations.conversationId,
            set: {
              parentConversationId: sql5`coalesce(${juniorConversations.parentConversationId}, excluded.parent_conversation_id)`,
            },
          });
      }
      /** Copy one conversation record and retained metrics into SQL during backfill. */
      async backfillConversation(sourceConversation, metrics) {
        const { visibility: _visibility, ...conversation } = sourceConversation;
        await this.withConversationMutation(
          conversation.conversationId,
          async () => {
            const existing = await this.get({
              conversationId: conversation.conversationId,
            });
            const sourceExecutionAtMs =
              conversation.execution.updatedAtMs ?? conversation.updatedAtMs;
            const existingExecutionAtMs =
              existing === void 0
                ? void 0
                : (existing.execution.updatedAtMs ?? existing.updatedAtMs);
            const refreshExecutionFromSource =
              existingExecutionAtMs === void 0 ||
              sourceExecutionAtMs >= existingExecutionAtMs;
            const mergedConversation = existing
              ? {
                  ...conversation,
                  channelName: existing.channelName ?? conversation.channelName,
                  createdAtMs: Math.min(
                    existing.createdAtMs,
                    conversation.createdAtMs,
                  ),
                  destination: existing.destination ?? conversation.destination,
                  lastActivityAtMs: Math.max(
                    existing.lastActivityAtMs,
                    conversation.lastActivityAtMs,
                  ),
                  actor: existing.actor ?? conversation.actor,
                  source: existing.source ?? conversation.source,
                  title: existing.title ?? conversation.title,
                  updatedAtMs: Math.max(
                    existing.updatedAtMs,
                    conversation.updatedAtMs,
                  ),
                  execution: refreshExecutionFromSource
                    ? conversation.execution
                    : existing.execution,
                }
              : conversation;
            await this.upsertConversation({ conversation: mergedConversation });
            if (metrics) {
              await this.executor
                .db()
                .update(juniorConversations)
                .set({
                  durationMs: metrics.durationMs,
                  usage: metrics.usage ?? null,
                  ...(refreshExecutionFromSource
                    ? {
                        metricRunId: conversation.execution.runId ?? null,
                        executionDurationMs: metrics.executionDurationMs,
                        executionUsage: metrics.executionUsage ?? null,
                      }
                    : {}),
                })
                .where(
                  and2(
                    eq2(
                      juniorConversations.conversationId,
                      conversation.conversationId,
                    ),
                    eq2(juniorConversations.durationMs, 0),
                    isNull(juniorConversations.usage),
                  ),
                );
            }
          },
        );
      }
      async listByActivity(args = {}) {
        const rows = await this.executor
          .db()
          .select({
            conversation: juniorConversations,
            destination: juniorDestinations,
            actorIdentity: juniorIdentities,
          })
          .from(juniorConversations)
          .leftJoin(
            juniorDestinations,
            eq2(juniorDestinations.id, juniorConversations.destinationId),
          )
          .leftJoin(
            juniorIdentities,
            eq2(juniorIdentities.id, juniorConversations.actorIdentityId),
          )
          .where(isNull(juniorConversations.parentConversationId))
          .orderBy(
            desc(juniorConversations.lastActivityAt),
            asc(juniorConversations.conversationId),
          )
          .limit(Math.max(0, args.limit ?? 1e4))
          .offset(Math.max(0, args.offset ?? 0));
        const conversations = [];
        for (const row of rows) {
          conversations.push(conversationFromRow(row));
        }
        return conversations;
      }
      async getDestinationVisibility(args) {
        const rows = await this.executor
          .db()
          .select({
            visibility: juniorDestinations.visibility,
          })
          .from(juniorDestinations)
          .where(
            and2(
              eq2(juniorDestinations.provider, args.provider),
              eq2(
                juniorDestinations.providerTenantId,
                tenantId2(args.providerTenantId),
              ),
              eq2(
                juniorDestinations.providerDestinationId,
                args.providerDestinationId,
              ),
            ),
          );
        const row = rows[0];
        if (!row) {
          return void 0;
        }
        return row.visibility === "public" ? "public" : "private";
      }
      /** Serialize all durable mutations for one conversation inside a SQL transaction. */
      async withConversationMutation(conversationId, callback) {
        return await this.executor.withLock(
          `${CONVERSATION_MUTATION_LOCK_PREFIX}:${conversationId}`,
          async () => await this.executor.transaction(callback),
        );
      }
      async readConversationRow(conversationId) {
        const rows = await this.executor
          .db()
          .select({
            conversation: juniorConversations,
            destination: juniorDestinations,
            actorIdentity: juniorIdentities,
          })
          .from(juniorConversations)
          .leftJoin(
            juniorDestinations,
            eq2(juniorDestinations.id, juniorConversations.destinationId),
          )
          .leftJoin(
            juniorIdentities,
            eq2(juniorIdentities.id, juniorConversations.actorIdentityId),
          )
          .where(eq2(juniorConversations.conversationId, conversationId));
        return rows[0];
      }
      /** Upsert the conversation row while preserving previously discovered nullable metadata fields. */
      async upsertConversation(args) {
        const { conversation } = args;
        const incomingExecutionVersion = sql5`coalesce(excluded.execution_updated_at, excluded.updated_at)`;
        const currentExecutionVersion = sql5`coalesce(${juniorConversations.executionUpdatedAt}, ${juniorConversations.updatedAt})`;
        const incomingExecutionIsFresh = sql5`${incomingExecutionVersion} >= ${currentExecutionVersion}`;
        const destinationId = await this.upsertDestination(
          destinationUpsertFromDestination({
            channelName: conversation.channelName,
            conversationId: conversation.conversationId,
            destination: conversation.destination,
            ...(conversation.visibility
              ? { visibility: conversation.visibility }
              : {}),
          }),
          conversation.updatedAtMs,
        );
        const actorIdentityObservation =
          actorIdentityForConversation(conversation);
        const actorIdentity = actorIdentityObservation
          ? await upsertIdentity(
              this.executor,
              actorIdentityObservation,
              conversation.updatedAtMs,
            )
          : void 0;
        await this.executor
          .db()
          .insert(juniorConversations)
          .values({
            conversationId: conversation.conversationId,
            schemaVersion: 1,
            source: conversation.source ?? null,
            originType: originTypeFromSource(conversation.source) ?? null,
            originId: null,
            originRunId: null,
            destinationId: destinationId ?? null,
            destination: null,
            actorIdentityId: actorIdentity?.id ?? null,
            creatorIdentityId: null,
            credentialSubjectIdentityId: null,
            actor: null,
            channelName: conversation.channelName ?? null,
            title: conversation.title ?? null,
            createdAt: dateFromMs2(conversation.createdAtMs),
            lastActivityAt: dateFromMs2(conversation.lastActivityAtMs),
            updatedAt: dateFromMs2(conversation.updatedAtMs),
            executionUpdatedAt:
              conversation.execution.updatedAtMs === void 0
                ? null
                : dateFromMs2(conversation.execution.updatedAtMs),
            executionStatus: conversation.execution.status,
            runId: conversation.execution.runId ?? null,
            lastCheckpointAt:
              conversation.execution.lastCheckpointAtMs === void 0
                ? null
                : dateFromMs2(conversation.execution.lastCheckpointAtMs),
            lastEnqueuedAt:
              conversation.execution.lastEnqueuedAtMs === void 0
                ? null
                : dateFromMs2(conversation.execution.lastEnqueuedAtMs),
          })
          .onConflictDoUpdate({
            target: juniorConversations.conversationId,
            set: {
              source: sql5`coalesce(excluded.source, ${juniorConversations.source})`,
              originType: sql5`coalesce(excluded.origin_type, ${juniorConversations.originType})`,
              originId: sql5`coalesce(excluded.origin_id, ${juniorConversations.originId})`,
              originRunId: sql5`coalesce(excluded.origin_run_id, ${juniorConversations.originRunId})`,
              destinationId: sql5`coalesce(excluded.destination_id, ${juniorConversations.destinationId})`,
              actorIdentityId: sql5`coalesce(excluded.actor_identity_id, ${juniorConversations.actorIdentityId})`,
              creatorIdentityId: sql5`coalesce(excluded.creator_identity_id, ${juniorConversations.creatorIdentityId})`,
              credentialSubjectIdentityId: sql5`coalesce(excluded.credential_subject_identity_id, ${juniorConversations.credentialSubjectIdentityId})`,
              channelName: sql5`coalesce(excluded.channel_name, ${juniorConversations.channelName})`,
              title: sql5`coalesce(excluded.title, ${juniorConversations.title})`,
              createdAt: sql5`least(${juniorConversations.createdAt}, excluded.created_at)`,
              lastActivityAt: sql5`greatest(${juniorConversations.lastActivityAt}, excluded.last_activity_at)`,
              updatedAt: sql5`greatest(${juniorConversations.updatedAt}, excluded.updated_at)`,
              executionUpdatedAt: sql5`case when ${incomingExecutionIsFresh} then excluded.execution_updated_at else ${juniorConversations.executionUpdatedAt} end`,
              executionStatus: sql5`case when ${incomingExecutionIsFresh} then excluded.execution_status else ${juniorConversations.executionStatus} end`,
              runId: sql5`case when ${incomingExecutionIsFresh} then excluded.run_id else ${juniorConversations.runId} end`,
              lastCheckpointAt: sql5`case when ${incomingExecutionIsFresh} then coalesce(excluded.last_checkpoint_at, ${juniorConversations.lastCheckpointAt}) else ${juniorConversations.lastCheckpointAt} end`,
              lastEnqueuedAt: sql5`case when ${incomingExecutionIsFresh} then coalesce(excluded.last_enqueued_at, ${juniorConversations.lastEnqueuedAt}) else ${juniorConversations.lastEnqueuedAt} end`,
            },
          });
      }
      async upsertDestination(destination, nowMs) {
        if (!destination) {
          return void 0;
        }
        const visibilityUpdate = destination.refreshVisibility
          ? sql5`excluded.visibility`
          : juniorDestinations.visibility;
        const rows = await this.executor
          .db()
          .insert(juniorDestinations)
          .values({
            id: randomUUID2(),
            provider: destination.provider,
            providerTenantId: tenantId2(destination.providerTenantId),
            providerDestinationId: destination.providerDestinationId,
            kind: destination.kind,
            parentDestinationId: null,
            displayName: destination.displayName ?? null,
            visibility: destination.visibility,
            metadata: destination.metadata ?? null,
            createdAt: dateFromMs2(nowMs),
            updatedAt: dateFromMs2(nowMs),
          })
          .onConflictDoUpdate({
            target: [
              juniorDestinations.provider,
              juniorDestinations.providerTenantId,
              juniorDestinations.providerDestinationId,
            ],
            set: {
              kind: sql5`excluded.kind`,
              displayName: sql5`coalesce(excluded.display_name, ${juniorDestinations.displayName})`,
              // Signal-less writes insert as private but must not clobber an
              // existing public/private value. Live source signals refresh this
              // field so converted channels converge on the next message.
              visibility: visibilityUpdate,
              metadata: sql5`coalesce(excluded.metadata_json, ${juniorDestinations.metadata})`,
              updatedAt: sql5`excluded.updated_at`,
            },
          })
          .returning({ id: juniorDestinations.id });
        return rows[0]?.id;
      }
    };
  },
});

// packages/junior/src/chat/coerce.ts
function toOptionalString(value) {
  return typeof value === "string" && value.trim() ? value : void 0;
}
function toOptionalNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function isRecord(value) {
  return typeof value === "object" && value !== null;
}
var init_coerce = __esm({
  "packages/junior/src/chat/coerce.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/actor.ts
import { z as z4 } from "zod";
import { actorSchema } from "@sentry/junior-plugin-api";
function isSyntheticActorUserId(value) {
  return value.toLowerCase() === "unknown";
}
function parseActorUserId(value) {
  if (typeof value !== "string" || value.length === 0) {
    return void 0;
  }
  if (value !== value.trim() || isSyntheticActorUserId(value)) {
    return void 0;
  }
  return value;
}
function parseStoredSlackActor(value) {
  const parsed = storedSlackActorSchema.safeParse(value);
  if (!parsed.success) {
    return void 0;
  }
  if (
    parsed.data.slackUserId !== void 0 &&
    !parseActorUserId(parsed.data.slackUserId)
  ) {
    return void 0;
  }
  if (parsed.data.teamId !== void 0 && !parseSlackTeamId(parsed.data.teamId)) {
    return void 0;
  }
  if (
    (parsed.data.platform !== void 0 || parsed.data.teamId !== void 0) &&
    (!parsed.data.platform || !parsed.data.teamId)
  ) {
    return void 0;
  }
  return parsed.data;
}
var exactStoredStringSchema, storedSlackActorSchema;
var init_actor = __esm({
  "packages/junior/src/chat/actor.ts"() {
    "use strict";
    init_ids();
    exactStoredStringSchema = z4
      .string()
      .min(1)
      .refine((value) => value === value.trim());
    storedSlackActorSchema = z4
      .object({
        email: exactStoredStringSchema.optional(),
        fullName: exactStoredStringSchema.optional(),
        platform: z4.literal("slack").optional(),
        slackUserId: exactStoredStringSchema.optional(),
        slackUserName: exactStoredStringSchema.optional(),
        teamId: exactStoredStringSchema.optional(),
      })
      .strict();
  },
});

// packages/junior/src/chat/state/locks.ts
var ACTIVE_LOCK_TTL_MS;
var init_locks = __esm({
  "packages/junior/src/chat/state/locks.ts"() {
    "use strict";
    ACTIVE_LOCK_TTL_MS = 9e4;
  },
});

// packages/junior/src/chat/state/adapter.ts
import { createMemoryState } from "@chat-adapter/state-memory";
import { createRedisState } from "@chat-adapter/state-redis";
function createPrefixedStateAdapter(base, prefix) {
  const prefixed = (value) => `${prefix}:${value}`;
  const unprefixed = (value) =>
    value.startsWith(`${prefix}:`) ? value.slice(prefix.length + 1) : value;
  const prefixLock = (lock) => ({
    ...lock,
    threadId: prefixed(lock.threadId),
  });
  const unprefixLock = (lock) => ({
    ...lock,
    threadId: unprefixed(lock.threadId),
  });
  return {
    appendToList: (key, value, options) =>
      base.appendToList(prefixed(key), value, options),
    connect: () => base.connect(),
    disconnect: () => base.disconnect(),
    subscribe: (threadId) => base.subscribe(prefixed(threadId)),
    unsubscribe: (threadId) => base.unsubscribe(prefixed(threadId)),
    isSubscribed: (threadId) => base.isSubscribed(prefixed(threadId)),
    acquireLock: async (threadId, ttlMs) => {
      const lock = await base.acquireLock(prefixed(threadId), ttlMs);
      return lock ? unprefixLock(lock) : null;
    },
    releaseLock: (lock) => base.releaseLock(prefixLock(lock)),
    extendLock: async (lock, ttlMs) => {
      const prefixedLock = prefixLock(lock);
      const extended = await base.extendLock(prefixedLock, ttlMs);
      if (extended) {
        lock.expiresAt = prefixedLock.expiresAt;
      }
      return extended;
    },
    forceReleaseLock: (threadId) => base.forceReleaseLock(prefixed(threadId)),
    enqueue: (threadId, entry, maxSize) =>
      base.enqueue(prefixed(threadId), entry, maxSize),
    dequeue: (threadId) => base.dequeue(prefixed(threadId)),
    queueDepth: (threadId) => base.queueDepth(prefixed(threadId)),
    get: (key) => base.get(prefixed(key)),
    getList: (key) => base.getList(prefixed(key)),
    set: (key, value, ttlMs) => base.set(prefixed(key), value, ttlMs),
    setIfNotExists: (key, value, ttlMs) =>
      base.setIfNotExists(prefixed(key), value, ttlMs),
    delete: (key) => base.delete(prefixed(key)),
  };
}
function createQueuedStateAdapter(base, options) {
  const heartbeats = /* @__PURE__ */ new Map();
  const shouldHeartbeatLock = (ttlMs) => ttlMs === ACTIVE_LOCK_TTL_MS;
  const heartbeatKey = (lock) => `${lock.threadId}:${lock.token}`;
  const stopHeartbeatByKey = (key) => {
    const heartbeat = heartbeats.get(key);
    if (!heartbeat) {
      return;
    }
    clearInterval(heartbeat.timer);
    heartbeats.delete(key);
  };
  const stopHeartbeat = (lock) => {
    stopHeartbeatByKey(heartbeatKey(lock));
  };
  const stopHeartbeatsForThread = (threadId) => {
    for (const [key, heartbeat] of heartbeats) {
      if (heartbeat.lock.threadId === threadId) {
        stopHeartbeatByKey(key);
      }
    }
  };
  const stopAllHeartbeats = () => {
    for (const key of heartbeats.keys()) {
      stopHeartbeatByKey(key);
    }
  };
  const runHeartbeat = async (key) => {
    const heartbeat = heartbeats.get(key);
    if (!heartbeat || heartbeat.inFlight) {
      return;
    }
    heartbeat.inFlight = true;
    try {
      if (Date.now() - heartbeat.startedAtMs >= options.activeLockMaxAgeMs) {
        stopHeartbeatByKey(key);
        return;
      }
      const extended = await base.extendLock(heartbeat.lock, heartbeat.ttlMs);
      if (!extended) {
        stopHeartbeatByKey(key);
        return;
      }
      heartbeat.lock.expiresAt = Date.now() + heartbeat.ttlMs;
    } catch {
    } finally {
      const current = heartbeats.get(key);
      if (current === heartbeat) {
        current.inFlight = false;
      }
    }
  };
  const startOrUpdateHeartbeat = (lock, ttlMs) => {
    const key = heartbeatKey(lock);
    const existing = heartbeats.get(key);
    if (existing) {
      existing.ttlMs = ttlMs;
      return;
    }
    const timer = setInterval(() => {
      void runHeartbeat(key);
    }, ACTIVE_LOCK_HEARTBEAT_MS);
    timer.unref?.();
    heartbeats.set(key, {
      inFlight: false,
      lock,
      startedAtMs: Date.now(),
      timer,
      ttlMs,
    });
  };
  const acquireLock = async (threadId, ttlMs) => {
    const lock = await base.acquireLock(threadId, ttlMs);
    if (lock && shouldHeartbeatLock(ttlMs)) {
      startOrUpdateHeartbeat(lock, ttlMs);
    }
    return lock;
  };
  return {
    appendToList: (key, value, options2) =>
      base.appendToList(key, value, options2),
    connect: () => base.connect(),
    disconnect: async () => {
      stopAllHeartbeats();
      await base.disconnect();
    },
    subscribe: (threadId) => base.subscribe(threadId),
    unsubscribe: (threadId) => base.unsubscribe(threadId),
    isSubscribed: (threadId) => base.isSubscribed(threadId),
    acquireLock,
    releaseLock: async (lock) => {
      stopHeartbeat(lock);
      await base.releaseLock(lock);
    },
    extendLock: async (lock, ttlMs) => {
      const extended = await base.extendLock(lock, ttlMs);
      if (extended) {
        lock.expiresAt = Date.now() + ttlMs;
        if (shouldHeartbeatLock(ttlMs)) {
          startOrUpdateHeartbeat(lock, ttlMs);
        } else {
          stopHeartbeat(lock);
        }
      } else {
        stopHeartbeat(lock);
      }
      return extended;
    },
    forceReleaseLock: async (threadId) => {
      stopHeartbeatsForThread(threadId);
      await base.forceReleaseLock(threadId);
    },
    enqueue: (threadId, entry, maxSize) =>
      base.enqueue(threadId, entry, maxSize),
    dequeue: (threadId) => base.dequeue(threadId),
    queueDepth: (threadId) => base.queueDepth(threadId),
    get: (key) => base.get(key),
    getList: (key) => base.getList(key),
    set: (key, value, ttlMs) => base.set(key, value, ttlMs),
    setIfNotExists: (key, value, ttlMs) =>
      base.setIfNotExists(key, value, ttlMs),
    delete: (key) => base.delete(key),
  };
}
function withOptionalPrefix(base, prefix) {
  return prefix ? createPrefixedStateAdapter(base, prefix) : base;
}
function createStateAdapter() {
  const config = getChatConfig();
  const activeLockMaxAgeMs = config.bot.turnTimeoutMs + ACTIVE_LOCK_TTL_MS;
  if (config.state.adapter === "memory") {
    redisStateAdapter = void 0;
    return createQueuedStateAdapter(
      withOptionalPrefix(createMemoryState(), config.state.keyPrefix),
      { activeLockMaxAgeMs },
    );
  }
  if (!config.state.redisUrl) {
    throw new Error("REDIS_URL is required for durable Slack thread state");
  }
  const redisState = createRedisState({
    url: config.state.redisUrl,
  });
  redisStateAdapter = redisState;
  return createQueuedStateAdapter(
    withOptionalPrefix(redisState, config.state.keyPrefix),
    { activeLockMaxAgeMs },
  );
}
function getOptionalRedisStateAdapter() {
  getStateAdapter();
  return redisStateAdapter;
}
async function getConnectedStateContext() {
  const adapter = getStateAdapter();
  await adapter.connect();
  return {
    redisStateAdapter: getOptionalRedisStateAdapter(),
    stateAdapter: adapter,
  };
}
async function getDefaultRedisStateAdapterFor(adapter) {
  if (adapter !== stateAdapter) {
    return void 0;
  }
  const context = await getConnectedStateContext();
  return context.stateAdapter === adapter ? context.redisStateAdapter : void 0;
}
function getStateAdapter() {
  if (!stateAdapter) {
    stateAdapter = createStateAdapter();
  }
  return stateAdapter;
}
var ACTIVE_LOCK_HEARTBEAT_MS, stateAdapter, redisStateAdapter;
var init_adapter = __esm({
  "packages/junior/src/chat/state/adapter.ts"() {
    "use strict";
    init_config();
    init_locks();
    ACTIVE_LOCK_HEARTBEAT_MS = 3e4;
  },
});

// packages/junior/src/chat/pi/messages.ts
import { z as z6 } from "zod";
var piMessageSchema, piContentMessageSchema;
var init_messages = __esm({
  "packages/junior/src/chat/pi/messages.ts"() {
    "use strict";
    piMessageSchema = z6
      .object({
        role: z6.string(),
      })
      .passthrough()
      .transform((value) => value);
    piContentMessageSchema = z6
      .object({
        content: z6.array(z6.unknown()),
        role: z6.string().min(1),
      })
      .passthrough()
      .transform((value) => value);
  },
});

// packages/junior/src/chat/state/session-log.ts
import { z as z7 } from "zod";
import { actorSchema as actorSchema2 } from "@sentry/junior-plugin-api";
var INITIAL_SESSION_ID,
  schemaVersionSchema,
  piMessageAuthoritySchema,
  piMessageProvenanceSchema,
  piMessageEntrySchema,
  projectionResetEntrySchema,
  actorRecordedEntrySchema,
  mcpProviderConnectedEntrySchema,
  authorizationKindSchema,
  authorizationRequestedEntrySchema,
  authorizationCompletedEntrySchema,
  transcriptRefSchema,
  toolExecutionStartedEntrySchema,
  subagentStartedEntrySchema,
  subagentEndedEntrySchema,
  sessionLogEntrySchema;
var init_session_log = __esm({
  "packages/junior/src/chat/state/session-log.ts"() {
    "use strict";
    init_config();
    init_messages();
    init_actor();
    init_adapter();
    INITIAL_SESSION_ID = "session_0";
    schemaVersionSchema = z7.union([z7.literal(1), z7.literal(2)]);
    piMessageAuthoritySchema = z7.union([
      z7.literal("instruction"),
      z7.literal("context"),
    ]);
    piMessageProvenanceSchema = z7
      .object({
        authority: piMessageAuthoritySchema,
        actor: actorSchema2.optional(),
      })
      .strict();
    piMessageEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("pi_message"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      message: piMessageSchema,
      provenance: piMessageProvenanceSchema.optional(),
      // Legacy v1 latest-wins actor, decoded into provenance on read.
      actor: storedSlackActorSchema.optional(),
    });
    projectionResetEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("projection_reset"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      messages: z7.array(piMessageSchema),
      provenance: z7.array(piMessageProvenanceSchema).optional(),
      // Legacy v1 latest-wins actor; v1 resets carry no per-message provenance.
      actor: storedSlackActorSchema.optional(),
    });
    actorRecordedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("actor_recorded"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      actor: storedSlackActorSchema,
    });
    mcpProviderConnectedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("mcp_provider_connected"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      provider: z7.string().min(1),
    });
    authorizationKindSchema = z7.union([
      z7.literal("plugin"),
      z7.literal("mcp"),
    ]);
    authorizationRequestedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("authorization_requested"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      createdAtMs: z7.number().int().nonnegative(),
      kind: authorizationKindSchema,
      provider: z7.string().min(1),
      actorId: z7.string().min(1),
      authorizationId: z7.string().min(1),
      delivery: z7.union([
        z7.literal("private_link_sent"),
        z7.literal("private_link_reused"),
      ]),
    });
    authorizationCompletedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("authorization_completed"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      createdAtMs: z7.number().int().nonnegative(),
      kind: authorizationKindSchema,
      provider: z7.string().min(1),
      actorId: z7.string().min(1),
      authorizationId: z7.string().min(1),
    });
    transcriptRefSchema = z7.object({
      type: z7.literal("advisor_session"),
      parentConversationId: z7.string().min(1),
      key: z7.string().min(1),
    });
    toolExecutionStartedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("tool_execution_started"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      createdAtMs: z7.number().int().nonnegative(),
      toolCallId: z7.string().min(1),
      toolName: z7.string().min(1),
      args: z7.unknown().optional(),
    });
    subagentStartedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("subagent_started"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      subagentInvocationId: z7.string().min(1),
      subagentKind: z7.string().min(1),
      parentToolCallId: z7.string().min(1).optional(),
      parentConversationId: z7.string().min(1),
      parentSessionId: z7.string().min(1).optional(),
      transcriptRef: transcriptRefSchema,
      historyMode: z7.literal("shared"),
      modelId: z7.string().min(1).optional(),
      reasoningLevel: z7.string().min(1).optional(),
      createdAtMs: z7.number().int().nonnegative(),
    });
    subagentEndedEntrySchema = z7.object({
      schemaVersion: schemaVersionSchema,
      type: z7.literal("subagent_ended"),
      sessionId: z7.string().min(1).default(INITIAL_SESSION_ID),
      subagentInvocationId: z7.string().min(1),
      outcome: z7.union([
        z7.literal("success"),
        z7.literal("error"),
        z7.literal("aborted"),
      ]),
      errorCode: z7.string().min(1).optional(),
      transcriptEndMessageIndex: z7.number().int().nonnegative().optional(),
      transcriptStartMessageIndex: z7.number().int().nonnegative().optional(),
      createdAtMs: z7.number().int().nonnegative(),
    });
    sessionLogEntrySchema = z7.discriminatedUnion("type", [
      piMessageEntrySchema,
      projectionResetEntrySchema,
      actorRecordedEntrySchema,
      mcpProviderConnectedEntrySchema,
      authorizationRequestedEntrySchema,
      authorizationCompletedEntrySchema,
      toolExecutionStartedEntrySchema,
      subagentStartedEntrySchema,
      subagentEndedEntrySchema,
    ]);
  },
});

// packages/junior/src/chat/model-profile.ts
import { z as z8 } from "zod";
var modelProfileSchema;
var init_model_profile = __esm({
  "packages/junior/src/chat/model-profile.ts"() {
    "use strict";
    modelProfileSchema = z8.string().regex(/^[a-z][a-z0-9_-]*$/);
  },
});

// packages/junior/src/chat/conversations/history.ts
import { z as z9 } from "zod";
var handoffModelProfileSchema,
  piMessageStepEntrySchema,
  contextEpochStartedEntrySchema,
  piMessageStepSchema,
  contextEpochStartSchema,
  mcpProviderConnectedEntrySchema2,
  authorizationKindSchema2,
  authorizationRequestedEntrySchema2,
  authorizationCompletedEntrySchema2,
  toolExecutionStartedEntrySchema2,
  visibleContextCompactedEntrySchema,
  subagentStartedEntrySchema2,
  subagentEndedEntrySchema2,
  appendableAgentStepEntrySchema,
  agentStepEntrySchema,
  newAgentStepSchema;
var init_history = __esm({
  "packages/junior/src/chat/conversations/history.ts"() {
    "use strict";
    init_messages();
    init_session_log();
    init_model_profile();
    handoffModelProfileSchema = modelProfileSchema.refine(
      (profile) => profile !== "standard",
      "handoff profile must not be standard",
    );
    piMessageStepEntrySchema = z9.object({
      type: z9.literal("pi_message"),
      schemaVersion: z9.number().int().optional(),
      message: piMessageSchema,
      provenance: piMessageProvenanceSchema.optional(),
    });
    contextEpochStartedEntrySchema = z9.union([
      z9
        .object({
          type: z9.literal("context_epoch_started"),
          reason: z9.literal("initial"),
          modelProfile: z9.literal("standard"),
          modelId: z9.string().min(1),
        })
        .strict(),
      z9
        .object({
          type: z9.literal("context_epoch_started"),
          reason: z9.literal("handoff"),
          modelProfile: handoffModelProfileSchema,
          modelId: z9.string().min(1),
        })
        .strict(),
      z9
        .object({
          type: z9.literal("context_epoch_started"),
          reason: z9.union([z9.literal("compaction"), z9.literal("rollback")]),
          // TODO(v0.97.0): Remove support for deployed compaction/rollback markers
          // without model bindings after those rows pass the retention horizon.
          modelProfile: z9.undefined().optional(),
          modelId: z9.undefined().optional(),
        })
        .strict(),
      z9
        .object({
          type: z9.literal("context_epoch_started"),
          reason: z9.union([z9.literal("compaction"), z9.literal("rollback")]),
          modelProfile: modelProfileSchema,
          modelId: z9.string().min(1),
        })
        .strict(),
    ]);
    piMessageStepSchema = z9
      .object({
        message: piMessageSchema,
        createdAtMs: z9.number().finite(),
        provenance: piMessageProvenanceSchema.optional(),
      })
      .strict();
    contextEpochStartSchema = z9.discriminatedUnion("reason", [
      z9
        .object({
          reason: z9.literal("initial"),
          modelProfile: z9.literal("standard"),
          modelId: z9.string().min(1),
          messages: z9.array(piMessageStepSchema),
        })
        .strict(),
      z9
        .object({
          reason: z9.literal("handoff"),
          modelProfile: handoffModelProfileSchema,
          modelId: z9.string().min(1),
          messages: z9.array(piMessageStepSchema),
        })
        .strict(),
      z9
        .object({
          reason: z9.union([z9.literal("compaction"), z9.literal("rollback")]),
          modelProfile: modelProfileSchema,
          modelId: z9.string().min(1),
          messages: z9.array(piMessageStepSchema),
        })
        .strict(),
    ]);
    mcpProviderConnectedEntrySchema2 = z9.object({
      type: z9.literal("mcp_provider_connected"),
      provider: z9.string().min(1),
    });
    authorizationKindSchema2 = z9.union([
      z9.literal("plugin"),
      z9.literal("mcp"),
    ]);
    authorizationRequestedEntrySchema2 = z9.object({
      type: z9.literal("authorization_requested"),
      kind: authorizationKindSchema2,
      provider: z9.string().min(1),
      actorId: z9.string().min(1),
      authorizationId: z9.string().min(1),
      delivery: z9.union([
        z9.literal("private_link_sent"),
        z9.literal("private_link_reused"),
      ]),
    });
    authorizationCompletedEntrySchema2 = z9.object({
      type: z9.literal("authorization_completed"),
      kind: authorizationKindSchema2,
      provider: z9.string().min(1),
      actorId: z9.string().min(1),
      authorizationId: z9.string().min(1),
    });
    toolExecutionStartedEntrySchema2 = z9.object({
      type: z9.literal("tool_execution_started"),
      toolCallId: z9.string().min(1),
      toolName: z9.string().min(1),
      args: z9.unknown().optional(),
    });
    visibleContextCompactedEntrySchema = z9.object({
      type: z9.literal("visible_context_compacted"),
      compactions: z9.array(
        z9.object({
          coveredMessageIds: z9.array(z9.string()),
          createdAtMs: z9.number(),
          id: z9.string().min(1),
          summary: z9.string(),
        }),
      ),
    });
    subagentStartedEntrySchema2 = z9
      .object({
        type: z9.literal("subagent_started"),
        subagentInvocationId: z9.string().min(1),
        subagentKind: z9.string().min(1),
        modelId: z9.string().min(1).optional(),
        parentToolCallId: z9.string().min(1).optional(),
        reasoningLevel: z9.string().min(1).optional(),
        childConversationId: z9.string().min(1),
        historyMode: z9.union([z9.literal("isolated"), z9.literal("shared")]),
      })
      .strict();
    subagentEndedEntrySchema2 = z9.object({
      type: z9.literal("subagent_ended"),
      subagentInvocationId: z9.string().min(1),
      outcome: z9.union([
        z9.literal("success"),
        z9.literal("error"),
        z9.literal("aborted"),
      ]),
      errorCode: z9.string().min(1).optional(),
    });
    appendableAgentStepEntrySchema = z9.union([
      piMessageStepEntrySchema,
      mcpProviderConnectedEntrySchema2,
      authorizationRequestedEntrySchema2,
      authorizationCompletedEntrySchema2,
      toolExecutionStartedEntrySchema2,
      visibleContextCompactedEntrySchema,
      subagentStartedEntrySchema2,
      subagentEndedEntrySchema2,
    ]);
    agentStepEntrySchema = z9.union([
      appendableAgentStepEntrySchema,
      contextEpochStartedEntrySchema,
    ]);
    newAgentStepSchema = z9
      .object({
        entry: appendableAgentStepEntrySchema,
        createdAtMs: z9.number().finite(),
      })
      .strict();
  },
});

// packages/junior/src/chat/conversations/sql/conversation-row.ts
import { sql as sql6 } from "drizzle-orm";
var init_conversation_row = __esm({
  "packages/junior/src/chat/conversations/sql/conversation-row.ts"() {
    "use strict";
    init_schema();
  },
});

// packages/junior/src/chat/conversations/sql/history.ts
import { and as and3, asc as asc2, eq as eq3, sql as sql7 } from "drizzle-orm";
var init_history2 = __esm({
  "packages/junior/src/chat/conversations/sql/history.ts"() {
    "use strict";
    init_history();
    init_conversation_row();
    init_schema();
  },
});

// packages/junior/src/chat/conversations/sql/messages.ts
import {
  and as and4,
  asc as asc3,
  eq as eq4,
  isNull as isNull2,
  sql as sql8,
} from "drizzle-orm";
var init_messages2 = __esm({
  "packages/junior/src/chat/conversations/sql/messages.ts"() {
    "use strict";
    init_conversation_row();
    init_schema();
  },
});

// packages/junior/src/chat/conversations/sql/search.ts
import {
  and as and5,
  desc as desc2,
  eq as eq5,
  inArray,
  isNull as isNull3,
  ne,
  sql as sql9,
} from "drizzle-orm";
var init_search = __esm({
  "packages/junior/src/chat/conversations/sql/search.ts"() {
    "use strict";
    init_schema();
  },
});

// packages/junior/src/db/neon.ts
import { AsyncLocalStorage } from "node:async_hooks";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
function createNeonJuniorSqlExecutor(args) {
  return new NeonExecutor(
    new Pool({
      connectionString: args.connectionString,
      max: 3,
    }),
  );
}
var NeonExecutor;
var init_neon = __esm({
  "packages/junior/src/db/neon.ts"() {
    "use strict";
    init_schema();
    NeonExecutor = class {
      constructor(pool) {
        this.pool = pool;
      }
      pool;
      transactionClient = new AsyncLocalStorage();
      savepointId = 0;
      db() {
        return drizzle(this.queryClient(), {
          schema: juniorSqlSchema,
        });
      }
      async execute(statement, params = []) {
        await this.queryClient().query(statement, [...params]);
      }
      async query(statement, params = []) {
        const result = await this.queryClient().query(statement, [...params]);
        return result.rows;
      }
      async transaction(callback) {
        const existingClient = this.transactionClient.getStore();
        if (existingClient) {
          const savepoint = `junior_savepoint_${++this.savepointId}`;
          await existingClient.query(`SAVEPOINT ${savepoint}`);
          try {
            const result = await callback();
            await existingClient.query(`RELEASE SAVEPOINT ${savepoint}`);
            return result;
          } catch (error) {
            await existingClient.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
            await existingClient.query(`RELEASE SAVEPOINT ${savepoint}`);
            throw error;
          }
        }
        const client = await this.pool.connect();
        try {
          await client.query("BEGIN");
          const result = await this.transactionClient.run(client, callback);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      }
      async withLock(lockName, callback) {
        if (!lockName) {
          throw new Error("SQL lock name is required");
        }
        const existingClient = this.transactionClient.getStore();
        if (existingClient) {
          await existingClient.query(
            "SELECT pg_advisory_xact_lock(hashtext($1))",
            [lockName],
          );
          return await callback();
        }
        const client = await this.pool.connect();
        try {
          await client.query("BEGIN");
          return await this.transactionClient.run(client, async () => {
            try {
              await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
                lockName,
              ]);
              const result = await callback();
              await client.query("COMMIT");
              return result;
            } catch (error) {
              await client.query("ROLLBACK");
              throw error;
            }
          });
        } finally {
          client.release();
        }
      }
      async withMigrationLock(migrationTable, callback) {
        const client = await this.pool.connect();
        const lockName = `junior:migrate:${migrationTable}`;
        try {
          await client.query("SELECT pg_advisory_lock(hashtext($1))", [
            lockName,
          ]);
          return await callback();
        } finally {
          client.release(true);
        }
      }
      async close() {
        await this.pool.end();
      }
      queryClient() {
        return this.transactionClient.getStore() ?? this.pool;
      }
    };
  },
});

// packages/junior/src/db/postgres.ts
import { AsyncLocalStorage as AsyncLocalStorage2 } from "node:async_hooks";
import pg from "pg";
import { drizzle as drizzle2 } from "drizzle-orm/node-postgres";
function createPostgresJuniorSqlExecutor(args) {
  return new PostgresExecutor(
    new Pool2({
      application_name: args.applicationName,
      connectionString: args.connectionString,
      max: 3,
    }),
  );
}
var Pool2, PostgresExecutor;
var init_postgres = __esm({
  "packages/junior/src/db/postgres.ts"() {
    "use strict";
    init_schema();
    ({ Pool: Pool2 } = pg);
    PostgresExecutor = class {
      constructor(pool) {
        this.pool = pool;
      }
      pool;
      transactionClient = new AsyncLocalStorage2();
      savepointId = 0;
      db() {
        return drizzle2(this.queryClient(), {
          schema: juniorSqlSchema,
        });
      }
      async execute(statement, params = []) {
        await this.queryClient().query(statement, [...params]);
      }
      async query(statement, params = []) {
        const result = await this.queryClient().query(statement, [...params]);
        return result.rows;
      }
      async transaction(callback) {
        const existingClient = this.transactionClient.getStore();
        if (existingClient) {
          const savepoint = `junior_savepoint_${++this.savepointId}`;
          await existingClient.query(`SAVEPOINT ${savepoint}`);
          try {
            const result = await callback();
            await existingClient.query(`RELEASE SAVEPOINT ${savepoint}`);
            return result;
          } catch (error) {
            await existingClient.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
            await existingClient.query(`RELEASE SAVEPOINT ${savepoint}`);
            throw error;
          }
        }
        const client = await this.pool.connect();
        try {
          await client.query("BEGIN");
          const result = await this.transactionClient.run(client, callback);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      }
      async withLock(lockName, callback) {
        if (!lockName) {
          throw new Error("SQL lock name is required");
        }
        const existingClient = this.transactionClient.getStore();
        if (existingClient) {
          await existingClient.query(
            "SELECT pg_advisory_xact_lock(hashtext($1))",
            [lockName],
          );
          return await callback();
        }
        const client = await this.pool.connect();
        try {
          await client.query("BEGIN");
          return await this.transactionClient.run(client, async () => {
            try {
              await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
                lockName,
              ]);
              const result = await callback();
              await client.query("COMMIT");
              return result;
            } catch (error) {
              await client.query("ROLLBACK");
              throw error;
            }
          });
        } finally {
          client.release();
        }
      }
      async withMigrationLock(migrationTable, callback) {
        const client = await this.pool.connect();
        const lockName = `junior:migrate:${migrationTable}`;
        try {
          await client.query("SELECT pg_advisory_lock(hashtext($1))", [
            lockName,
          ]);
          return await callback();
        } finally {
          client.release(true);
        }
      }
      async close() {
        await this.pool.end();
      }
      queryClient() {
        return this.transactionClient.getStore() ?? this.pool;
      }
    };
  },
});

// packages/junior/src/db/executor.ts
function createJuniorSqlExecutor(args) {
  if (args.driver === "postgres") {
    return createPostgresJuniorSqlExecutor(args);
  }
  return createNeonJuniorSqlExecutor(args);
}
var init_executor = __esm({
  "packages/junior/src/db/executor.ts"() {
    "use strict";
    init_neon();
    init_postgres();
  },
});

// packages/junior/src/chat/db.ts
var init_db = __esm({
  "packages/junior/src/chat/db.ts"() {
    "use strict";
    init_config();
    init_store();
    init_history2();
    init_messages2();
    init_search();
    init_executor();
  },
});

// packages/junior/src/chat/conversations/visible-compactions.ts
var init_visible_compactions = __esm({
  "packages/junior/src/chat/conversations/visible-compactions.ts"() {
    "use strict";
    init_db();
  },
});

// packages/junior/src/chat/sentry.ts
var sentry_exports = {};
__export(sentry_exports, {
  captureException: () => captureException,
  captureMessage: () => captureMessage,
  continueTrace: () => continueTrace,
  flush: () => flush,
  getActiveSpan: () => getActiveSpan,
  getClient: () => getClient,
  getGlobalScope: () => getGlobalScope,
  getTraceData: () => getTraceData,
  init: () => init,
  logger: () => logger,
  setTag: () => setTag,
  setUser: () => setUser,
  spanToJSON: () => spanToJSON,
  startInactiveSpan: () => startInactiveSpan,
  startSpan: () => startSpan,
  vercelAIIntegration: () => vercelAIIntegration,
  withActiveSpan: () => withActiveSpan,
  withScope: () => withScope,
  withStreamedSpan: () => withStreamedSpan,
});
import {
  captureException,
  captureMessage,
  continueTrace,
  flush,
  getActiveSpan,
  getClient,
  getGlobalScope,
  getTraceData,
  init,
  logger,
  setTag,
  setUser,
  spanToJSON,
  startInactiveSpan,
  startSpan,
  vercelAIIntegration,
  withActiveSpan,
  withScope,
  withStreamedSpan,
} from "@sentry/node";
import * as node_star from "@sentry/node";
var init_sentry = __esm({
  "packages/junior/src/chat/sentry.ts"() {
    "use strict";
    __reExport(sentry_exports, node_star);
  },
});

// packages/junior/src/deployment.ts
function toOptionalTrimmed(value) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : void 0;
}
function getDeploymentServiceVersion() {
  return (
    toOptionalTrimmed(process.env.SENTRY_RELEASE) ??
    toOptionalTrimmed(process.env.VERCEL_GIT_COMMIT_SHA)
  );
}
function getDeploymentTelemetryAttributes() {
  const attributes = {};
  const serviceVersion = getDeploymentServiceVersion();
  const deploymentId = toOptionalTrimmed(process.env.VERCEL_DEPLOYMENT_ID);
  if (serviceVersion) {
    attributes["service.version"] = serviceVersion;
  }
  if (deploymentId) {
    attributes["deployment.id"] = deploymentId;
  }
  return attributes;
}
var init_deployment = __esm({
  "packages/junior/src/deployment.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/logging.ts
import { AsyncLocalStorage as AsyncLocalStorage3 } from "node:async_hooks";
import {
  ConfigError,
  configureSync,
  getConfig,
  getLogger,
} from "@logtape/logtape";
var contextStorage,
  deploymentLogAttributes,
  CONSOLE_PRIORITY_KEYS,
  CONSOLE_PRIORITY_INDEX;
var init_logging = __esm({
  "packages/junior/src/chat/logging.ts"() {
    "use strict";
    init_coerce();
    init_identity();
    init_sentry();
    init_sentry();
    init_deployment();
    contextStorage = new AsyncLocalStorage3();
    deploymentLogAttributes = getDeploymentTelemetryAttributes();
    CONSOLE_PRIORITY_KEYS = [
      "gen_ai.conversation.id",
      "event.name",
      "app.log.source",
      "exception.message",
      "messaging.message.id",
      "trace_id",
      "span_id",
      "messaging.message.conversation_id",
      "messaging.destination.name",
      "app.run.id",
      "app.message.kind",
    ];
    CONSOLE_PRIORITY_INDEX = new Map(
      CONSOLE_PRIORITY_KEYS.map((key, index6) => [key, index6]),
    );
  },
});

// packages/junior/src/chat/pi/sdk.ts
import {
  completeSimple,
  getEnvApiKey,
  getModels,
  registerApiProvider,
} from "@earendil-works/pi-ai/compat";
import {
  stream,
  streamSimple,
} from "@earendil-works/pi-ai/api/anthropic-messages";
var init_sdk = __esm({
  "packages/junior/src/chat/pi/sdk.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/optional-string.ts
var init_optional_string = __esm({
  "packages/junior/src/chat/optional-string.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/slack/context.ts
import { z as z10 } from "zod";
var slackMessageEnvelopeSchema,
  rawSlackMessageSchema,
  nestedRawSlackMessageSchema;
var init_context = __esm({
  "packages/junior/src/chat/slack/context.ts"() {
    "use strict";
    init_coerce();
    init_ids();
    init_timestamp();
    slackMessageEnvelopeSchema = z10.object({
      raw: z10.unknown().optional(),
    });
    rawSlackMessageSchema = z10.object({
      channel: z10.unknown().optional(),
      message: z10.unknown().optional(),
      team: z10.unknown().optional(),
      team_id: z10.unknown().optional(),
      thread_ts: z10.unknown().optional(),
      ts: z10.unknown().optional(),
      user_team: z10.unknown().optional(),
    });
    nestedRawSlackMessageSchema = z10.object({
      ts: z10.unknown().optional(),
    });
  },
});

// packages/junior/src/chat/conversation-privacy.ts
import { AsyncLocalStorage as AsyncLocalStorage4 } from "node:async_hooks";
var conversationPrivacyStorage;
var init_conversation_privacy = __esm({
  "packages/junior/src/chat/conversation-privacy.ts"() {
    "use strict";
    init_context();
    conversationPrivacyStorage = new AsyncLocalStorage4();
  },
});

// packages/junior/src/chat/xml.ts
var init_xml = __esm({
  "packages/junior/src/chat/xml.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/current-instruction.ts
var CURRENT_INSTRUCTION_TAG,
  CURRENT_INSTRUCTION_OPEN_PREFIX,
  CURRENT_INSTRUCTION_OPEN_BARE,
  CURRENT_INSTRUCTION_OPEN_ATTR_PREFIX,
  CURRENT_INSTRUCTION_CLOSE;
var init_current_instruction = __esm({
  "packages/junior/src/chat/current-instruction.ts"() {
    "use strict";
    init_xml();
    CURRENT_INSTRUCTION_TAG = "current-instruction";
    CURRENT_INSTRUCTION_OPEN_PREFIX = `<${CURRENT_INSTRUCTION_TAG}`;
    CURRENT_INSTRUCTION_OPEN_BARE = `<${CURRENT_INSTRUCTION_TAG}>`;
    CURRENT_INSTRUCTION_OPEN_ATTR_PREFIX = `<${CURRENT_INSTRUCTION_TAG} `;
    CURRENT_INSTRUCTION_CLOSE = `
</${CURRENT_INSTRUCTION_TAG}>`;
  },
});

// packages/junior/src/chat/turn-context-tag.ts
var TURN_CONTEXT_TAG;
var init_turn_context_tag = __esm({
  "packages/junior/src/chat/turn-context-tag.ts"() {
    "use strict";
    TURN_CONTEXT_TAG = "runtime-turn-context";
  },
});

// packages/junior/src/chat/pi/transcript.ts
var RUNTIME_TURN_CONTEXT_START,
  EMBEDDED_THREAD_CONTEXT_TAGS,
  EMBEDDED_THREAD_CONTEXT_PATTERN;
var init_transcript = __esm({
  "packages/junior/src/chat/pi/transcript.ts"() {
    "use strict";
    init_current_instruction();
    init_turn_context_tag();
    RUNTIME_TURN_CONTEXT_START = `<${TURN_CONTEXT_TAG}>`;
    EMBEDDED_THREAD_CONTEXT_TAGS = [
      "recent-thread-messages",
      "thread-compactions",
      "thread-transcript",
      "thread-background",
    ];
    EMBEDDED_THREAD_CONTEXT_PATTERN = new RegExp(
      `<(${EMBEDDED_THREAD_CONTEXT_TAGS.join("|")})(?:\\s[^>]*)?>[\\s\\S]*?</\\1>`,
      "g",
    );
  },
});

// packages/junior/src/chat/services/provider-retry.ts
var init_provider_retry = __esm({
  "packages/junior/src/chat/services/provider-retry.ts"() {
    "use strict";
    init_transcript();
  },
});

// packages/junior/src/chat/pi/client.ts
import { createGatewayProvider } from "@ai-sdk/gateway";
import { embedMany, generateObject } from "ai";
var init_client = __esm({
  "packages/junior/src/chat/pi/client.ts"() {
    "use strict";
    init_sdk();
    init_logging();
    init_logging();
    init_optional_string();
    init_conversation_privacy();
    init_provider_retry();
    registerApiProvider({
      api: "anthropic-messages",
      stream,
      streamSimple,
    });
  },
});

// packages/junior/src/chat/services/context-budget.ts
var init_context_budget = __esm({
  "packages/junior/src/chat/services/context-budget.ts"() {
    "use strict";
    init_config();
    init_client();
  },
});

// packages/junior/src/chat/services/conversation-memory.ts
var init_conversation_memory = __esm({
  "packages/junior/src/chat/services/conversation-memory.ts"() {
    "use strict";
    init_config();
    init_logging();
    init_context_budget();
    init_timestamp();
    init_xml();
  },
});

// packages/junior/src/chat/conversations/visible-messages.ts
var init_visible_messages = __esm({
  "packages/junior/src/chat/conversations/visible-messages.ts"() {
    "use strict";
    init_db();
    init_visible_compactions();
    init_conversation_memory();
  },
});

// packages/junior/src/chat/conversations/legacy-advisor-session.ts
import { z as z11 } from "zod";
var legacyAdvisorMessagesSchema;
var init_legacy_advisor_session = __esm({
  "packages/junior/src/chat/conversations/legacy-advisor-session.ts"() {
    "use strict";
    init_messages();
    init_adapter();
    legacyAdvisorMessagesSchema = z11.array(piMessageSchema);
  },
});

// packages/junior/src/chat/conversations/sql/legacy-history-import.ts
import { eq as eq6, sql as sql10 } from "drizzle-orm";
var init_legacy_history_import = __esm({
  "packages/junior/src/chat/conversations/sql/legacy-history-import.ts"() {
    "use strict";
    init_xml();
    init_session_log();
    init_history();
    init_schema();
  },
});

// packages/junior/src/chat/conversations/legacy-import.ts
import { eq as eq7 } from "drizzle-orm";
import { z as z12 } from "zod";
var legacyVisibleMessageSchema,
  legacyCompactionSchema,
  legacyThreadStateSnapshotSchema;
var init_legacy_import = __esm({
  "packages/junior/src/chat/conversations/legacy-import.ts"() {
    "use strict";
    init_visible_messages();
    init_adapter();
    init_session_log();
    init_legacy_advisor_session();
    init_schema();
    init_db();
    init_history2();
    init_legacy_history_import();
    legacyVisibleMessageSchema = z12.object({
      id: z12.string(),
      role: z12.enum(["user", "assistant", "system"]),
      text: z12.string(),
      createdAtMs: z12.number().finite(),
      author: z12.object({}).passthrough().optional(),
      meta: z12.object({}).passthrough().optional(),
    });
    legacyCompactionSchema = z12.object({
      coveredMessageIds: z12.array(z12.string()),
      createdAtMs: z12.number().finite(),
      id: z12.string(),
      summary: z12.string(),
    });
    legacyThreadStateSnapshotSchema = z12.object({
      conversation: z12
        .object({
          compactions: z12.array(legacyCompactionSchema).optional(),
          messages: z12.array(legacyVisibleMessageSchema).optional(),
          stats: z12
            .object({ updatedAtMs: z12.number().finite().optional() })
            .passthrough()
            .optional(),
        })
        .passthrough()
        .optional(),
    });
  },
});

// packages/junior/src/cli/upgrade/migrations/conversations-sql.ts
init_config();
init_store();

// packages/junior/src/chat/task-execution/state.ts
init_coerce();
init_config();
init_destination();
init_actor();
init_adapter();

// packages/junior/src/chat/state/ttl.ts
var JUNIOR_THREAD_STATE_TTL_MS = 7 * 24 * 60 * 60 * 1e3;

// packages/junior/src/chat/task-execution/state.ts
var CONVERSATION_PREFIX = "junior:conversation";
var CONVERSATION_SCHEMA_VERSION = 1;
var CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH = 1e4;
var CONVERSATION_INDEX_LOCK_TTL_MS = 1e4;
var CONVERSATION_INDEX_LOCK_WAIT_MS = 2e3;
var CONVERSATION_INDEX_LOCK_RETRY_MS = 25;
var CONVERSATION_MUTATION_LOCK_TTL_MS = 1e4;
var CONVERSATION_MUTATION_WAIT_MS = 1e4;
var CONVERSATION_MUTATION_RETRY_MS = 25;
var InvalidConversationRecordError = class extends Error {
  constructor(conversationId) {
    super(`Conversation record is invalid for ${conversationId}`);
    this.name = "InvalidConversationRecordError";
  }
};
var ConversationMutationFencedError = class extends Error {
  constructor(conversationId) {
    super(
      `Conversation mutation lock was lost before write for ${conversationId}`,
    );
    this.name = "ConversationMutationFencedError";
  }
};
var CONVERSATION_BY_ACTIVITY_INDEX_KEY = `${CONVERSATION_PREFIX}:by-activity`;
var CONVERSATION_ACTIVE_INDEX_KEY = `${CONVERSATION_PREFIX}:active`;
function conversationKey(conversationId) {
  return `${CONVERSATION_PREFIX}:${conversationId}`;
}
function indexLockKey(indexKey) {
  return `${indexKey}:lock`;
}
function mutationLockKey(conversationId) {
  return `${CONVERSATION_PREFIX}:mutation:${conversationId}`;
}
function now2() {
  return Date.now();
}
function compareMessages(left, right) {
  return (
    left.createdAtMs - right.createdAtMs ||
    left.receivedAtMs - right.receivedAtMs ||
    left.inboundMessageId.localeCompare(right.inboundMessageId)
  );
}
function compareIndexDescending(left, right) {
  return (
    right.score - left.score ||
    right.conversationId.localeCompare(left.conversationId)
  );
}
function compareIndexAscending(left, right) {
  return (
    left.score - right.score ||
    left.conversationId.localeCompare(right.conversationId)
  );
}
function uniqueStrings(values) {
  return [...new Set(values)];
}
function normalizeSource(value) {
  if (
    value === "api" ||
    value === "internal" ||
    value === "local" ||
    value === "plugin" ||
    value === "resource_event" ||
    value === "scheduler" ||
    value === "slack"
  ) {
    return value;
  }
  return void 0;
}
function normalizeExecutionStatus(value) {
  if (
    value === "awaiting_resume" ||
    value === "failed" ||
    value === "idle" ||
    value === "pending" ||
    value === "running"
  ) {
    return value;
  }
  return void 0;
}
function normalizeMetadata(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  return value;
}
function normalizeInput(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const text7 = toOptionalString(value.text);
  if (!text7) {
    return void 0;
  }
  return {
    text: text7,
    authorId: toOptionalString(value.authorId),
    attachments: Array.isArray(value.attachments)
      ? [...value.attachments]
      : void 0,
    metadata: normalizeMetadata(value.metadata),
  };
}
function normalizeMessage(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const conversationId = toOptionalString(value.conversationId);
  const inboundMessageId = toOptionalString(value.inboundMessageId);
  const source = normalizeSource(value.source);
  const destination = parseDestination(value.destination);
  const createdAtMs = toOptionalNumber(value.createdAtMs);
  const receivedAtMs = toOptionalNumber(value.receivedAtMs);
  const input = normalizeInput(value.input);
  if (
    !conversationId ||
    !destination ||
    !inboundMessageId ||
    !source ||
    typeof createdAtMs !== "number" ||
    typeof receivedAtMs !== "number" ||
    !input
  ) {
    return void 0;
  }
  return {
    conversationId,
    destination,
    inboundMessageId,
    source,
    createdAtMs,
    receivedAtMs,
    input,
    injectedAtMs: toOptionalNumber(value.injectedAtMs),
    attemptCount: toOptionalNumber(value.attemptCount),
  };
}
function normalizeActor(value) {
  return parseStoredSlackActor(value);
}
function normalizeLease(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const token = toOptionalString(value.token);
  const acquiredAtMs = toOptionalNumber(value.acquiredAtMs);
  const lastCheckInAtMs = toOptionalNumber(value.lastCheckInAtMs);
  const expiresAtMs = toOptionalNumber(value.expiresAtMs);
  if (
    !token ||
    typeof acquiredAtMs !== "number" ||
    typeof lastCheckInAtMs !== "number" ||
    typeof expiresAtMs !== "number"
  ) {
    return void 0;
  }
  return {
    token,
    acquiredAtMs,
    lastCheckInAtMs,
    expiresAtMs,
  };
}
function normalizeExecution(conversationId, value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const status = normalizeExecutionStatus(value.status);
  if (!status) {
    return void 0;
  }
  const pendingMessages2 = Array.isArray(value.pendingMessages)
    ? value.pendingMessages
        .map(normalizeMessage)
        .filter((message) => Boolean(message))
        .filter((message) => message.conversationId === conversationId)
        .filter((message) => message.injectedAtMs === void 0)
        .sort(compareMessages)
    : [];
  const inboundMessageIds = Array.isArray(value.inboundMessageIds)
    ? uniqueStrings(
        value.inboundMessageIds
          .map((id) => (typeof id === "string" ? id : void 0))
          .filter((id) => Boolean(id)),
      )
    : [];
  const lease = normalizeLease(value.lease);
  const normalizedStatus =
    status === "idle" && lease
      ? "running"
      : status === "idle" && pendingMessages2.length > 0
        ? "pending"
        : status;
  return {
    status: normalizedStatus,
    inboundMessageIds: uniqueStrings([
      ...inboundMessageIds,
      ...pendingMessages2.map((message) => message.inboundMessageId),
    ]),
    pendingCount: pendingMessages2.length,
    pendingMessages: pendingMessages2,
    lease,
    lastCheckpointAtMs: toOptionalNumber(value.lastCheckpointAtMs),
    lastEnqueuedAtMs: toOptionalNumber(value.lastEnqueuedAtMs),
    runId: toOptionalString(value.runId),
    updatedAtMs: toOptionalNumber(value.updatedAtMs),
  };
}
function normalizeConversation(conversationId, value) {
  if (!isRecord(value) || value.schemaVersion !== CONVERSATION_SCHEMA_VERSION) {
    return void 0;
  }
  const storedConversationId = toOptionalString(value.conversationId);
  const createdAtMs = toOptionalNumber(value.createdAtMs);
  const lastActivityAtMs = toOptionalNumber(value.lastActivityAtMs);
  const updatedAtMs = toOptionalNumber(value.updatedAtMs);
  const execution = normalizeExecution(conversationId, value.execution);
  const destination =
    value.destination === void 0 ? void 0 : parseDestination(value.destination);
  if (
    storedConversationId !== conversationId ||
    typeof createdAtMs !== "number" ||
    typeof lastActivityAtMs !== "number" ||
    typeof updatedAtMs !== "number" ||
    !execution ||
    (value.destination !== void 0 && !destination)
  ) {
    return void 0;
  }
  if (
    execution.pendingMessages.length > 0 &&
    (!destination ||
      execution.pendingMessages.some(
        (message) => !sameDestination(message.destination, destination),
      ))
  ) {
    return void 0;
  }
  return {
    schemaVersion: CONVERSATION_SCHEMA_VERSION,
    conversationId,
    createdAtMs,
    lastActivityAtMs,
    updatedAtMs,
    execution,
    ...(destination ? { destination } : {}),
    ...(toOptionalString(value.title)
      ? { title: toOptionalString(value.title) }
      : {}),
    ...(toOptionalString(value.channelName)
      ? { channelName: toOptionalString(value.channelName) }
      : {}),
    ...(normalizeActor(value.actor)
      ? { actor: normalizeActor(value.actor) }
      : {}),
    ...(normalizeSource(value.source)
      ? { source: normalizeSource(value.source) }
      : {}),
  };
}
function emptyConversation2(args) {
  return {
    schemaVersion: CONVERSATION_SCHEMA_VERSION,
    conversationId: args.conversationId,
    createdAtMs: args.nowMs,
    lastActivityAtMs: args.nowMs,
    updatedAtMs: args.nowMs,
    ...(args.destination ? { destination: args.destination } : {}),
    ...(args.source ? { source: args.source } : {}),
    execution: {
      status: "idle",
      inboundMessageIds: [],
      pendingCount: 0,
      pendingMessages: [],
      updatedAtMs: args.nowMs,
    },
  };
}
function pendingMessages(conversation) {
  return [...conversation.execution.pendingMessages].sort(compareMessages);
}
function isRunnableStatus(status) {
  return status !== "failed" && status !== "idle";
}
function hasRunnableWork(conversation) {
  return (
    isRunnableStatus(conversation.execution.status) ||
    pendingMessages(conversation).length > 0
  );
}
function executionWithPendingMessages(execution, pending) {
  const pendingMessages2 = [...pending].sort(compareMessages);
  const status =
    execution.status === "idle" && execution.lease
      ? "running"
      : execution.status === "idle" && pendingMessages2.length > 0
        ? "pending"
        : execution.status;
  return {
    ...execution,
    status,
    inboundMessageIds: uniqueStrings([
      ...execution.inboundMessageIds,
      ...pendingMessages2.map((message) => message.inboundMessageId),
    ]),
    pendingMessages: pendingMessages2,
    pendingCount: pendingMessages2.length,
  };
}
function withExecutionUpdate(conversation, execution, nowMs) {
  return {
    ...conversation,
    updatedAtMs: nowMs,
    execution: {
      ...executionWithPendingMessages(execution, execution.pendingMessages),
      updatedAtMs: nowMs,
    },
  };
}
async function getConnectedState(stateAdapter2) {
  const state = stateAdapter2 ?? getStateAdapter();
  await state.connect();
  return state;
}
async function sleep(ms) {
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
}
async function withIndexLock(state, indexKey, callback) {
  const startedAtMs = now2();
  let lock;
  while (true) {
    lock = await state.acquireLock(
      indexLockKey(indexKey),
      CONVERSATION_INDEX_LOCK_TTL_MS,
    );
    if (lock) {
      break;
    }
    if (now2() - startedAtMs >= CONVERSATION_INDEX_LOCK_WAIT_MS) {
      throw new Error(
        `Could not acquire conversation index lock for ${indexKey}`,
      );
    }
    await sleep(CONVERSATION_INDEX_LOCK_RETRY_MS);
  }
  try {
    return await callback();
  } finally {
    await state.releaseLock(lock);
  }
}
function normalizeIndexEntry(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const conversationId = toOptionalString(value.conversationId);
  const score = toOptionalNumber(value.score);
  if (!conversationId || typeof score !== "number") {
    return void 0;
  }
  return { conversationId, score };
}
function uniqueIndexEntries(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  const entries = /* @__PURE__ */ new Map();
  for (const item of value) {
    const entry = normalizeIndexEntry(item);
    if (!entry) {
      continue;
    }
    const existing = entries.get(entry.conversationId);
    if (!existing || entry.score > existing.score) {
      entries.set(entry.conversationId, entry);
    }
  }
  return [...entries.values()];
}
function retainedIndexEntries(indexKey, entries) {
  if (indexKey === CONVERSATION_BY_ACTIVITY_INDEX_KEY) {
    return entries
      .sort(compareIndexDescending)
      .slice(0, CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH);
  }
  if (indexKey === CONVERSATION_ACTIVE_INDEX_KEY) {
    return entries.sort(compareIndexAscending);
  }
  throw new Error(`Unknown conversation index ${indexKey}`);
}
function redisIndexKey(indexKey) {
  const prefix = getChatConfig().state.keyPrefix;
  return [...(prefix ? [prefix] : []), indexKey].join(":");
}
function parseRedisIndexEntries(values) {
  if (!Array.isArray(values)) {
    return [];
  }
  const entries = [];
  for (let index6 = 0; index6 < values.length; index6 += 2) {
    const conversationId = toOptionalString(values[index6]);
    const score =
      typeof values[index6 + 1] === "number"
        ? values[index6 + 1]
        : Number(values[index6 + 1]);
    if (!conversationId || !Number.isFinite(score)) {
      continue;
    }
    entries.push({ conversationId, score });
  }
  return entries;
}
function redisConversationIndexStore(client) {
  const upsertBoundedActivityScript = `
    redis.call("ZADD", KEYS[1], ARGV[1], ARGV[2])
    redis.call("PEXPIRE", KEYS[1], ARGV[3])
    local extra = redis.call("ZCARD", KEYS[1]) - tonumber(ARGV[4])
    if extra > 0 then
      redis.call("ZREMRANGEBYRANK", KEYS[1], 0, extra - 1)
    end
    return 1
  `;
  return {
    async list(args) {
      const key = redisIndexKey(args.indexKey);
      const limit = args.limit;
      const offset = Math.max(0, args.offset ?? 0);
      if (limit === 0) {
        return [];
      }
      const values =
        args.scoreMax !== void 0
          ? await client.sendCommand([
              "ZRANGEBYSCORE",
              key,
              "-inf",
              String(args.scoreMax),
              "WITHSCORES",
              ...(limit !== void 0 || offset > 0
                ? ["LIMIT", String(offset), String(limit ?? 1e9)]
                : []),
            ])
          : await client.sendCommand([
              args.order === "asc" ? "ZRANGE" : "ZREVRANGE",
              key,
              String(offset),
              String(limit === void 0 ? -1 : offset + Math.max(0, limit - 1)),
              "WITHSCORES",
            ]);
      return parseRedisIndexEntries(values);
    },
    async remove(args) {
      await client.sendCommand([
        "ZREM",
        redisIndexKey(args.indexKey),
        args.conversationId,
      ]);
    },
    async upsert(args) {
      const key = redisIndexKey(args.indexKey);
      if (args.indexKey === CONVERSATION_BY_ACTIVITY_INDEX_KEY) {
        await client.sendCommand([
          "EVAL",
          upsertBoundedActivityScript,
          "1",
          key,
          String(args.score),
          args.conversationId,
          String(JUNIOR_THREAD_STATE_TTL_MS),
          String(CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH),
        ]);
        return;
      }
      if (args.indexKey === CONVERSATION_ACTIVE_INDEX_KEY) {
        await client.sendCommand([
          "ZADD",
          key,
          String(args.score),
          args.conversationId,
        ]);
        await client.sendCommand([
          "PEXPIRE",
          key,
          String(JUNIOR_THREAD_STATE_TTL_MS),
        ]);
        return;
      }
      throw new Error(`Unknown conversation index ${args.indexKey}`);
    },
  };
}
function emulatedConversationIndexStore(state) {
  const readIndex = async (indexKey) =>
    uniqueIndexEntries(await state.get(indexKey));
  const writeIndex = async (indexKey, entries) => {
    await state.set(indexKey, entries, JUNIOR_THREAD_STATE_TTL_MS);
  };
  return {
    async list(args) {
      const entries = (await readIndex(args.indexKey))
        .filter((entry) =>
          args.scoreMax === void 0 ? true : entry.score <= args.scoreMax,
        )
        .sort(
          args.order === "asc" ? compareIndexAscending : compareIndexDescending,
        );
      const offset = Math.max(0, args.offset ?? 0);
      return entries.slice(
        offset,
        args.limit === void 0 ? entries.length : offset + args.limit,
      );
    },
    async remove(args) {
      await withIndexLock(state, args.indexKey, async () => {
        const entries = await readIndex(args.indexKey);
        const next = entries.filter(
          (entry) => entry.conversationId !== args.conversationId,
        );
        if (next.length === entries.length) {
          return;
        }
        await writeIndex(args.indexKey, next);
      });
    },
    async upsert(args) {
      await withIndexLock(state, args.indexKey, async () => {
        const entries = await readIndex(args.indexKey);
        const withoutCurrent = entries.filter(
          (entry) => entry.conversationId !== args.conversationId,
        );
        const next = retainedIndexEntries(args.indexKey, [
          ...withoutCurrent,
          { conversationId: args.conversationId, score: args.score },
        ]);
        await writeIndex(args.indexKey, next);
      });
    },
  };
}
async function getConversationIndexStore(state) {
  const redisStateAdapter2 = await getDefaultRedisStateAdapterFor(state);
  if (redisStateAdapter2) {
    return redisConversationIndexStore(redisStateAdapter2.getClient());
  }
  return emulatedConversationIndexStore(state);
}
async function upsertIndexEntry(args) {
  const index6 = await getConversationIndexStore(args.state);
  await index6.upsert({
    conversationId: args.conversationId,
    indexKey: args.indexKey,
    score: args.score,
  });
}
async function removeIndexEntry(args) {
  const index6 = await getConversationIndexStore(args.state);
  await index6.remove({
    conversationId: args.conversationId,
    indexKey: args.indexKey,
  });
}
async function acquireMutationLock(state, conversationId) {
  const startedAtMs = now2();
  while (true) {
    const lock = await state.acquireLock(
      mutationLockKey(conversationId),
      CONVERSATION_MUTATION_LOCK_TTL_MS,
    );
    if (lock) {
      return lock;
    }
    if (now2() - startedAtMs >= CONVERSATION_MUTATION_WAIT_MS) {
      throw new Error(
        `Could not acquire conversation mutation lock for ${conversationId}`,
      );
    }
    await sleep(CONVERSATION_MUTATION_RETRY_MS);
  }
}
async function withConversationMutation(args, callback) {
  const state = await getConnectedState(args.state);
  const lock = await acquireMutationLock(state, args.conversationId);
  try {
    return await callback(state, lock);
  } finally {
    await state.releaseLock(lock);
  }
}
async function readConversation(state, conversationId) {
  const raw = await state.get(conversationKey(conversationId));
  if (raw == null) {
    return void 0;
  }
  const conversation = normalizeConversation(conversationId, raw);
  if (!conversation) {
    throw new InvalidConversationRecordError(conversationId);
  }
  return conversation;
}
async function writeConversation(state, lock, conversation) {
  const execution = executionWithPendingMessages(
    conversation.execution,
    conversation.execution.pendingMessages,
  );
  const next = {
    ...conversation,
    execution,
  };
  const fenced = await state.extendLock(
    lock,
    CONVERSATION_MUTATION_LOCK_TTL_MS,
  );
  if (!fenced) {
    throw new ConversationMutationFencedError(next.conversationId);
  }
  await state.set(
    conversationKey(next.conversationId),
    next,
    JUNIOR_THREAD_STATE_TTL_MS,
  );
  await upsertIndexEntry({
    state,
    indexKey: CONVERSATION_BY_ACTIVITY_INDEX_KEY,
    conversationId: next.conversationId,
    score: next.lastActivityAtMs,
  });
  if (!hasRunnableWork(next)) {
    await removeIndexEntry({
      state,
      indexKey: CONVERSATION_ACTIVE_INDEX_KEY,
      conversationId: next.conversationId,
    });
    return;
  }
  await upsertIndexEntry({
    state,
    indexKey: CONVERSATION_ACTIVE_INDEX_KEY,
    conversationId: next.conversationId,
    score: next.execution.updatedAtMs ?? next.updatedAtMs,
  });
}
function assertSameConversationDestination2(args) {
  if (!args.current || sameDestination(args.current, args.next)) {
    return;
  }
  throw new Error(
    `Conversation destination changed for ${args.conversationId}`,
  );
}
async function getConversation(args) {
  const state = await getConnectedState(args.state);
  return await readConversation(state, args.conversationId);
}
async function recordConversationActivity(args) {
  const nowMs = args.nowMs ?? now2();
  const activityAtMs = args.activityAtMs ?? nowMs;
  await withConversationMutation(args, async (state, lock) => {
    const existing = await readConversation(state, args.conversationId);
    if (existing && args.destination) {
      assertSameConversationDestination2({
        conversationId: args.conversationId,
        current: existing.destination,
        next: args.destination,
      });
    }
    const current =
      existing ??
      emptyConversation2({
        conversationId: args.conversationId,
        destination: args.destination,
        nowMs,
        source: args.source,
      });
    await writeConversation(state, lock, {
      ...current,
      ...((current.destination ?? args.destination)
        ? { destination: current.destination ?? args.destination }
        : {}),
      ...((current.source ?? args.source)
        ? { source: current.source ?? args.source }
        : {}),
      ...((current.channelName ?? args.channelName)
        ? { channelName: current.channelName ?? args.channelName }
        : {}),
      ...((current.actor ?? args.actor)
        ? { actor: current.actor ?? args.actor }
        : {}),
      ...((current.title ?? args.title)
        ? { title: current.title ?? args.title }
        : {}),
      lastActivityAtMs: Math.max(current.lastActivityAtMs, activityAtMs),
      updatedAtMs: nowMs,
      execution: executionWithPendingMessages(
        current.execution,
        current.execution.pendingMessages,
      ),
    });
  });
}
async function recordConversationExecution(args) {
  const nowMs = args.updatedAtMs;
  await withConversationMutation(args, async (state, lock) => {
    const existing = await readConversation(state, args.conversationId);
    if (existing && args.destination) {
      assertSameConversationDestination2({
        conversationId: args.conversationId,
        current: existing.destination,
        next: args.destination,
      });
    }
    const current =
      existing ??
      emptyConversation2({
        conversationId: args.conversationId,
        destination: args.destination,
        nowMs,
        source: args.source,
      });
    await writeConversation(
      state,
      lock,
      withExecutionUpdate(
        {
          ...current,
          ...((current.destination ?? args.destination)
            ? { destination: current.destination ?? args.destination }
            : {}),
          ...((current.source ?? args.source)
            ? { source: current.source ?? args.source }
            : {}),
          ...((current.channelName ?? args.channelName)
            ? { channelName: current.channelName ?? args.channelName }
            : {}),
          ...((current.actor ?? args.actor)
            ? { actor: current.actor ?? args.actor }
            : {}),
          ...((current.title ?? args.title)
            ? { title: current.title ?? args.title }
            : {}),
          createdAtMs: Math.min(current.createdAtMs, args.createdAtMs),
          lastActivityAtMs: Math.max(
            current.lastActivityAtMs,
            args.lastActivityAtMs,
          ),
        },
        {
          ...current.execution,
          ...args.execution,
        },
        nowMs,
      ),
    );
  });
}
async function listConversationsByActivity(args = {}) {
  const state = await getConnectedState(args.state);
  const index6 = await getConversationIndexStore(state);
  const entries = await index6.list({
    indexKey: CONVERSATION_BY_ACTIVITY_INDEX_KEY,
    limit: args.limit ?? CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH,
    offset: args.offset,
    order: "desc",
  });
  const conversations = [];
  for (const entry of entries) {
    try {
      const conversation = await readConversation(state, entry.conversationId);
      if (conversation) {
        conversations.push(conversation);
      }
    } catch (error) {
      if (!(error instanceof InvalidConversationRecordError)) {
        throw error;
      }
      await removeIndexEntry({
        state,
        indexKey: CONVERSATION_BY_ACTIVITY_INDEX_KEY,
        conversationId: entry.conversationId,
      });
    }
  }
  return conversations;
}

// packages/junior/src/chat/conversations/state.ts
function createStateConversationStore(state) {
  return {
    get: (args) => getConversation({ ...args, state }),
    // Task-execution state has no destination records, so visibility is never
    // source-confirmed here and cross-context reads fail closed to private.
    getDestinationVisibility: async () => void 0,
    // Child conversations are a SQL-only concept and never use this legacy
    // metadata path.
    ensureChildConversation: async () => void 0,
    recordActivity: (args) => recordConversationActivity({ ...args, state }),
    recordExecution: (args) => recordConversationExecution({ ...args, state }),
    listByActivity: (args) => listConversationsByActivity({ ...args, state }),
  };
}

// packages/junior/src/usage-schema.ts
import { z as z5 } from "zod";
var usageCostSchema = z5
  .object({
    input: z5.number().finite().nonnegative().optional(),
    output: z5.number().finite().nonnegative().optional(),
    cacheRead: z5.number().finite().nonnegative().optional(),
    cacheWrite: z5.number().finite().nonnegative().optional(),
    total: z5.number().finite().nonnegative().optional(),
  })
  .strict();
var usageSchema = z5
  .object({
    inputTokens: z5.number().int().nonnegative().optional(),
    outputTokens: z5.number().int().nonnegative().optional(),
    cachedInputTokens: z5.number().int().nonnegative().optional(),
    cacheCreationTokens: z5.number().int().nonnegative().optional(),
    reasoningTokens: z5.number().int().nonnegative().optional(),
    totalTokens: z5.number().int().nonnegative().optional(),
    cost: usageCostSchema.optional(),
  })
  .strict();

// packages/junior/src/chat/usage.ts
var agentTurnUsageSchema = usageSchema;
var COMPONENT_USAGE_FIELDS = [
  "inputTokens",
  "outputTokens",
  "cachedInputTokens",
  "cacheCreationTokens",
];
var COST_COMPONENT_FIELDS = ["input", "output", "cacheRead", "cacheWrite"];
function hasAgentTurnUsage(usage) {
  return Boolean(
    usage &&
    (Object.entries(usage).some(
      ([field, value]) =>
        field !== "cost" && typeof value === "number" && Number.isFinite(value),
    ) ||
      Object.values(usage.cost ?? {}).some(
        (value) => typeof value === "number" && Number.isFinite(value),
      )),
  );
}
function getFiniteCount(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : void 0;
}
function getFiniteCost(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, value)
    : void 0;
}
function addCost(left, right) {
  return Math.round(((left ?? 0) + right) * 1e12) / 1e12;
}
function getComponentTotal(usage) {
  let total;
  for (const field of COMPONENT_USAGE_FIELDS) {
    const value = getFiniteCount(usage[field]);
    if (value === void 0) continue;
    total = (total ?? 0) + value;
  }
  return total;
}
function addAgentTurnUsage(...usages) {
  const components = {};
  let componentTotal;
  let totalOnlyTokens;
  let reasoningTokens;
  const cost = {};
  for (const usage of usages) {
    if (!usage) continue;
    const reasoning = getFiniteCount(usage.reasoningTokens);
    if (reasoning !== void 0) {
      reasoningTokens = (reasoningTokens ?? 0) + reasoning;
    }
    if (usage.cost) {
      for (const field of [...COST_COMPONENT_FIELDS, "total"]) {
        const value = getFiniteCost(usage.cost[field]);
        if (value === void 0) continue;
        cost[field] = addCost(cost[field], value);
      }
    }
    const usageComponentTotal = getComponentTotal(usage);
    if (usageComponentTotal !== void 0) {
      componentTotal = (componentTotal ?? 0) + usageComponentTotal;
      for (const field of COMPONENT_USAGE_FIELDS) {
        const value = getFiniteCount(usage[field]);
        if (value === void 0) continue;
        components[field] = (components[field] ?? 0) + value;
      }
      continue;
    }
    const totalTokens = getFiniteCount(usage.totalTokens);
    if (totalTokens !== void 0) {
      totalOnlyTokens = (totalOnlyTokens ?? 0) + totalTokens;
    }
  }
  if (totalOnlyTokens !== void 0) {
    return {
      totalTokens: totalOnlyTokens + (componentTotal ?? 0),
      ...(reasoningTokens !== void 0 ? { reasoningTokens } : {}),
      ...(Object.keys(cost).length > 0 ? { cost } : {}),
    };
  }
  const result = {
    ...components,
    ...(reasoningTokens !== void 0 ? { reasoningTokens } : {}),
    ...(Object.keys(cost).length > 0 ? { cost } : {}),
  };
  return hasAgentTurnUsage(result) ? result : void 0;
}

// packages/junior/src/chat/state/turn-session.ts
init_actor();
init_session_log();
import { THREAD_STATE_TTL_MS } from "chat";
import {
  actorSchema as actorSchema3,
  destinationSchema as destinationSchema2,
  sourceSchema,
} from "@sentry/junior-plugin-api";
import { z as z13 } from "zod";

// packages/junior/src/chat/conversations/projection.ts
init_session_log();
init_db();
init_legacy_import();

// packages/junior/src/chat/state/turn-session.ts
init_adapter();
init_db();
var AGENT_TURN_SESSION_PREFIX = "junior:agent_turn_session";
var AGENT_TURN_SESSION_INDEX_KEY = `${AGENT_TURN_SESSION_PREFIX}:index`;
var AGENT_TURN_SESSION_INDEX_READ_CONCURRENCY = 25;
var agentTurnSessionStatusSchema = z13.enum([
  "running",
  "awaiting_resume",
  "completed",
  "failed",
  "abandoned",
]);
var agentTurnSurfaceSchema = z13.enum([
  "slack",
  "api",
  "scheduler",
  "internal",
]);
var agentTurnResumeReasonSchema = z13.enum(["timeout", "auth", "yield"]);
var nonNegativeNumberSchema = z13.number().finite().nonnegative();
var seqCursorSchema = z13.number().int().min(-1);
var agentTurnSessionSummarySchema = z13
  .object({
    channelName: z13.string().min(1).optional(),
    version: z13.number().int().nonnegative(),
    conversationId: z13.string().min(1),
    cumulativeDurationMs: nonNegativeNumberSchema,
    cumulativeUsage: agentTurnUsageSchema.optional(),
    destination: destinationSchema2.optional(),
    source: sourceSchema.optional(),
    lastProgressAtMs: nonNegativeNumberSchema,
    loadedSkillNames: z13.array(z13.string()).optional(),
    modelId: z13.string().min(1).optional(),
    reasoningLevel: z13.string().min(1).optional(),
    actor: actorSchema3.optional(),
    resumeReason: agentTurnResumeReasonSchema.optional(),
    resumedFromSliceId: z13.number().int().nonnegative().optional(),
    sessionId: z13.string().min(1),
    sliceId: z13.number().int().nonnegative(),
    startedAtMs: nonNegativeNumberSchema,
    state: agentTurnSessionStatusSchema,
    surface: agentTurnSurfaceSchema.optional(),
    traceId: z13.string().optional(),
    updatedAtMs: nonNegativeNumberSchema,
  })
  .strict();
var storedAgentTurnSessionRecordSchema = agentTurnSessionSummarySchema
  .extend({
    actors: z13.array(actorSchema3).optional(),
    committedSeq: seqCursorSchema,
    errorMessage: z13.string().optional(),
    turnStartSeq: seqCursorSchema.optional(),
  })
  .strict();
function agentTurnSessionConversationIndexKey(conversationId) {
  return `${AGENT_TURN_SESSION_PREFIX}:conversation:${conversationId}:index`;
}
function parseAgentTurnSessionSummary(value) {
  return agentTurnSessionSummarySchema.parse(value);
}
async function readAgentTurnSessionSummariesFromIndex(key, stateAdapter2) {
  await stateAdapter2.connect();
  const values = await stateAdapter2.getList(key);
  const summaries = /* @__PURE__ */ new Map();
  for (const value of [...values].reverse()) {
    const summary = parseAgentTurnSessionSummary(value);
    const key2 = `${summary.conversationId}:${summary.sessionId}`;
    if (!summaries.has(key2)) {
      summaries.set(key2, summary);
    }
  }
  return [...summaries.values()].sort(
    (left, right) => right.updatedAtMs - left.updatedAtMs,
  );
}
async function listAgentTurnSessionSummariesForConversations(
  stateAdapter2,
  conversationIds,
) {
  const ids = [...new Set(conversationIds)];
  const globalSummaries = await readAgentTurnSessionSummariesFromIndex(
    AGENT_TURN_SESSION_INDEX_KEY,
    stateAdapter2,
  );
  const globalByConversation = /* @__PURE__ */ new Map();
  for (const summary of globalSummaries) {
    globalByConversation.set(summary.conversationId, [
      ...(globalByConversation.get(summary.conversationId) ?? []),
      summary,
    ]);
  }
  const summariesByConversation = /* @__PURE__ */ new Map();
  let nextIndex = 0;
  const readNext = async () => {
    while (nextIndex < ids.length) {
      const conversationId = ids[nextIndex];
      nextIndex += 1;
      if (!conversationId) continue;
      const summaries = await readAgentTurnSessionSummariesFromIndex(
        agentTurnSessionConversationIndexKey(conversationId),
        stateAdapter2,
      );
      summariesByConversation.set(
        conversationId,
        summaries.length > 0
          ? summaries
          : (globalByConversation.get(conversationId) ?? []),
      );
    }
  };
  await Promise.all(
    Array.from(
      {
        length: Math.min(AGENT_TURN_SESSION_INDEX_READ_CONCURRENCY, ids.length),
      },
      readNext,
    ),
  );
  return summariesByConversation;
}

// packages/junior/src/cli/upgrade/migrations/conversations-sql.ts
init_executor();
var CONVERSATION_BACKFILL_LIMIT = 1e4;
async function migrateConversationsToSql(context, options = {}) {
  const source = createStateConversationStore(context.stateAdapter);
  let target = options.target;
  let closeTarget;
  if (!target) {
    const { sql: sql11 } = getChatConfig();
    const executor = createJuniorSqlExecutor({
      connectionString: sql11.databaseUrl,
      driver: sql11.driver,
    });
    target = createSqlStore(executor);
    closeTarget = () => executor.close();
  }
  const limit = Math.max(1, options.batchSize ?? CONVERSATION_BACKFILL_LIMIT);
  try {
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
    const summaries = await listAgentTurnSessionSummariesForConversations(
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
        : void 0;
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
          : void 0,
      );
    }
    return {
      existing: 0,
      migrated: conversations.length,
      missing: 0,
      scanned: conversations.length,
    };
  } finally {
    await closeTarget?.();
  }
}

// ../../../../../../private/tmp/0006_conversations_to_sql-entry.ts
var migration = {
  apiVersion: 1,
  async up(context) {
    return await migrateConversationsToSql(
      { stateAdapter: context.state, io: { info: context.log } },
      { target: createSqlStore(context.sql) },
    );
  },
};
var conversations_to_sql_entry_default = migration;
export {
  conversations_to_sql_entry_default as default,
  migrateConversationsToSql,
};
