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
    for (let key3 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key3) && key3 !== except)
        __defProp(to, key3, {
          get: () => from[key3],
          enumerable:
            !(desc3 = __getOwnPropDesc(from, key3)) || desc3.enumerable,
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
var init_identity = __esm({
  "packages/junior/src/chat/identities/identity.ts"() {
    "use strict";
  },
});

// packages/junior/src/chat/identities/sql.ts
import { and, eq, sql as sql4 } from "drizzle-orm";
var init_sql = __esm({
  "packages/junior/src/chat/identities/sql.ts"() {
    "use strict";
    init_schema();
    init_identity();
  },
});

// packages/junior/src/chat/conversations/sql/store.ts
import {
  and as and2,
  asc,
  desc,
  eq as eq2,
  isNull,
  sql as sql5,
} from "drizzle-orm";
var init_store = __esm({
  "packages/junior/src/chat/conversations/sql/store.ts"() {
    "use strict";
    init_destination();
    init_sql();
    init_schema();
  },
});

// packages/junior/src/chat/pi/messages.ts
import { z as z4 } from "zod";
var piMessageSchema, piContentMessageSchema;
var init_messages = __esm({
  "packages/junior/src/chat/pi/messages.ts"() {
    "use strict";
    piMessageSchema = z4
      .object({
        role: z4.string(),
      })
      .passthrough()
      .transform((value) => value);
    piContentMessageSchema = z4
      .object({
        content: z4.array(z4.unknown()),
        role: z4.string().min(1),
      })
      .passthrough()
      .transform((value) => value);
  },
});

// packages/junior/src/chat/actor.ts
import { z as z5 } from "zod";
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
    exactStoredStringSchema = z5
      .string()
      .min(1)
      .refine((value) => value === value.trim());
    storedSlackActorSchema = z5
      .object({
        email: exactStoredStringSchema.optional(),
        fullName: exactStoredStringSchema.optional(),
        platform: z5.literal("slack").optional(),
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
    appendToList: (key3, value, options) =>
      base.appendToList(prefixed(key3), value, options),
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
    get: (key3) => base.get(prefixed(key3)),
    getList: (key3) => base.getList(prefixed(key3)),
    set: (key3, value, ttlMs) => base.set(prefixed(key3), value, ttlMs),
    setIfNotExists: (key3, value, ttlMs) =>
      base.setIfNotExists(prefixed(key3), value, ttlMs),
    delete: (key3) => base.delete(prefixed(key3)),
  };
}
function createQueuedStateAdapter(base, options) {
  const heartbeats = /* @__PURE__ */ new Map();
  const shouldHeartbeatLock = (ttlMs) => ttlMs === ACTIVE_LOCK_TTL_MS;
  const heartbeatKey = (lock) => `${lock.threadId}:${lock.token}`;
  const stopHeartbeatByKey = (key3) => {
    const heartbeat = heartbeats.get(key3);
    if (!heartbeat) {
      return;
    }
    clearInterval(heartbeat.timer);
    heartbeats.delete(key3);
  };
  const stopHeartbeat = (lock) => {
    stopHeartbeatByKey(heartbeatKey(lock));
  };
  const stopHeartbeatsForThread = (threadId) => {
    for (const [key3, heartbeat] of heartbeats) {
      if (heartbeat.lock.threadId === threadId) {
        stopHeartbeatByKey(key3);
      }
    }
  };
  const stopAllHeartbeats = () => {
    for (const key3 of heartbeats.keys()) {
      stopHeartbeatByKey(key3);
    }
  };
  const runHeartbeat = async (key3) => {
    const heartbeat = heartbeats.get(key3);
    if (!heartbeat || heartbeat.inFlight) {
      return;
    }
    heartbeat.inFlight = true;
    try {
      if (Date.now() - heartbeat.startedAtMs >= options.activeLockMaxAgeMs) {
        stopHeartbeatByKey(key3);
        return;
      }
      const extended = await base.extendLock(heartbeat.lock, heartbeat.ttlMs);
      if (!extended) {
        stopHeartbeatByKey(key3);
        return;
      }
      heartbeat.lock.expiresAt = Date.now() + heartbeat.ttlMs;
    } catch {
    } finally {
      const current = heartbeats.get(key3);
      if (current === heartbeat) {
        current.inFlight = false;
      }
    }
  };
  const startOrUpdateHeartbeat = (lock, ttlMs) => {
    const key3 = heartbeatKey(lock);
    const existing = heartbeats.get(key3);
    if (existing) {
      existing.ttlMs = ttlMs;
      return;
    }
    const timer = setInterval(() => {
      void runHeartbeat(key3);
    }, ACTIVE_LOCK_HEARTBEAT_MS);
    timer.unref?.();
    heartbeats.set(key3, {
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
    appendToList: (key3, value, options2) =>
      base.appendToList(key3, value, options2),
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
    get: (key3) => base.get(key3),
    getList: (key3) => base.getList(key3),
    set: (key3, value, ttlMs) => base.set(key3, value, ttlMs),
    setIfNotExists: (key3, value, ttlMs) =>
      base.setIfNotExists(key3, value, ttlMs),
    delete: (key3) => base.delete(key3),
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

// packages/junior/src/chat/state/session-log.ts
import { z as z6 } from "zod";
import { actorSchema as actorSchema2 } from "@sentry/junior-plugin-api";
function instructionProvenance(actor) {
  return actor
    ? { authority: "instruction", actor }
    : { authority: "instruction" };
}
function isDefaultContextProvenance(provenance) {
  return provenance.authority === "context" && !provenance.actor;
}
function legacyActorProvenance(actor) {
  if (actor.teamId && actor.slackUserId && actor.platform) {
    return instructionProvenance({
      platform: "slack",
      teamId: actor.teamId,
      userId: actor.slackUserId,
      ...(actor.slackUserName ? { userName: actor.slackUserName } : {}),
      ...(actor.fullName ? { fullName: actor.fullName } : {}),
      ...(actor.email ? { email: actor.email } : {}),
    });
  }
  return unattributedContextProvenance;
}
function key(scope) {
  const prefix = getChatConfig().state.keyPrefix;
  return [
    ...(prefix ? [prefix] : []),
    AGENT_SESSION_LOG_PREFIX,
    scope.conversationId,
  ].join(":");
}
function rawKey(scope) {
  return [AGENT_SESSION_LOG_PREFIX, scope.conversationId].join(":");
}
function storedRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value
    : void 0;
}
function migrateStoredEntry(value) {
  const record = storedRecord(value);
  if (!record) {
    return value;
  }
  const migrated = { ...record };
  if ("requester" in migrated && !("actor" in migrated)) {
    migrated.actor = migrated.requester;
  }
  delete migrated.requester;
  if (migrated.type === "requester_recorded") {
    migrated.type = "actor_recorded";
  }
  if ("requesterId" in migrated && !("actorId" in migrated)) {
    migrated.actorId = migrated.requesterId;
  }
  delete migrated.requesterId;
  return migrated;
}
function piEntry(message, sessionId, provenance) {
  return {
    schemaVersion: AGENT_SESSION_LOG_SCHEMA_VERSION,
    type: "pi_message",
    sessionId,
    message,
    // Ambient context is the decode default, so only attributed/instruction
    // provenance needs to be persisted on the entry.
    ...(provenance && !isDefaultContextProvenance(provenance)
      ? { provenance }
      : {}),
  };
}
function decode(value) {
  if (typeof value === "string") {
    return decode(JSON.parse(value));
  }
  const parsed = sessionLogEntrySchema.safeParse(migrateStoredEntry(value));
  if (parsed.success) {
    return parsed.data;
  }
  return piEntry(piMessageSchema.parse(value), INITIAL_SESSION_ID);
}
function redisStore(redisStateAdapter2) {
  const client = redisStateAdapter2.getClient();
  return {
    async append({ entries, scope, ttlMs }) {
      const listKey = key(scope);
      if (entries.length > 0) {
        await client.rPush(
          listKey,
          entries.map((entry) => JSON.stringify(entry)),
        );
      }
      await client.pExpire(listKey, Math.max(1, ttlMs));
    },
    async read(scope) {
      const values = await client.lRange(key(scope), 0, -1);
      return values.map(decode);
    },
  };
}
function stateStore() {
  const stateAdapter2 = getStateAdapter();
  return {
    async append({ entries, scope, ttlMs }) {
      const listKey = rawKey(scope);
      const lock = await stateAdapter2.acquireLock(
        `${listKey}:commit`,
        STATE_STORE_LOCK_TTL_MS,
      );
      if (!lock) {
        throw new Error("Could not acquire session log commit lock");
      }
      try {
        const existingValue = await stateAdapter2.get(listKey);
        const existingEntries = Array.isArray(existingValue)
          ? existingValue.map(decode)
          : (await stateAdapter2.getList(listKey)).map(decode);
        await stateAdapter2.set(
          listKey,
          [...existingEntries, ...entries],
          Math.max(1, ttlMs),
        );
      } finally {
        await stateAdapter2.releaseLock(lock);
      }
    },
    async read(scope) {
      const listKey = rawKey(scope);
      const value = await stateAdapter2.get(listKey);
      if (Array.isArray(value)) {
        return value.map(decode);
      }
      const values = await stateAdapter2.getList(listKey);
      return values.map(decode);
    },
  };
}
async function defaultStore() {
  const { redisStateAdapter: redisStateAdapter2, stateAdapter: stateAdapter2 } =
    await getConnectedStateContext();
  if (redisStateAdapter2) {
    return redisStore(redisStateAdapter2);
  }
  await stateAdapter2.connect();
  return stateStore();
}
async function loadEntries(args) {
  const store = args.store ?? (await defaultStore());
  return (await store.read(args)).map(decode);
}
async function readSessionLogEntries(args) {
  return loadEntries(args);
}
var AGENT_SESSION_LOG_PREFIX,
  AGENT_SESSION_LOG_SCHEMA_VERSION,
  INITIAL_SESSION_ID,
  STATE_STORE_LOCK_TTL_MS,
  schemaVersionSchema,
  piMessageAuthoritySchema,
  piMessageProvenanceSchema,
  unattributedContextProvenance,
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
  sessionLogEntrySchema,
  contextProvenance;
var init_session_log = __esm({
  "packages/junior/src/chat/state/session-log.ts"() {
    "use strict";
    init_config();
    init_messages();
    init_actor();
    init_adapter();
    AGENT_SESSION_LOG_PREFIX = "junior:agent-session-log";
    AGENT_SESSION_LOG_SCHEMA_VERSION = 2;
    INITIAL_SESSION_ID = "session_0";
    STATE_STORE_LOCK_TTL_MS = 5e3;
    schemaVersionSchema = z6.union([z6.literal(1), z6.literal(2)]);
    piMessageAuthoritySchema = z6.union([
      z6.literal("instruction"),
      z6.literal("context"),
    ]);
    piMessageProvenanceSchema = z6
      .object({
        authority: piMessageAuthoritySchema,
        actor: actorSchema2.optional(),
      })
      .strict();
    unattributedContextProvenance = {
      authority: "context",
    };
    piMessageEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("pi_message"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      message: piMessageSchema,
      provenance: piMessageProvenanceSchema.optional(),
      // Legacy v1 latest-wins actor, decoded into provenance on read.
      actor: storedSlackActorSchema.optional(),
    });
    projectionResetEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("projection_reset"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      messages: z6.array(piMessageSchema),
      provenance: z6.array(piMessageProvenanceSchema).optional(),
      // Legacy v1 latest-wins actor; v1 resets carry no per-message provenance.
      actor: storedSlackActorSchema.optional(),
    });
    actorRecordedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("actor_recorded"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      actor: storedSlackActorSchema,
    });
    mcpProviderConnectedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("mcp_provider_connected"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      provider: z6.string().min(1),
    });
    authorizationKindSchema = z6.union([
      z6.literal("plugin"),
      z6.literal("mcp"),
    ]);
    authorizationRequestedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("authorization_requested"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      createdAtMs: z6.number().int().nonnegative(),
      kind: authorizationKindSchema,
      provider: z6.string().min(1),
      actorId: z6.string().min(1),
      authorizationId: z6.string().min(1),
      delivery: z6.union([
        z6.literal("private_link_sent"),
        z6.literal("private_link_reused"),
      ]),
    });
    authorizationCompletedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("authorization_completed"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      createdAtMs: z6.number().int().nonnegative(),
      kind: authorizationKindSchema,
      provider: z6.string().min(1),
      actorId: z6.string().min(1),
      authorizationId: z6.string().min(1),
    });
    transcriptRefSchema = z6.object({
      type: z6.literal("advisor_session"),
      parentConversationId: z6.string().min(1),
      key: z6.string().min(1),
    });
    toolExecutionStartedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("tool_execution_started"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      createdAtMs: z6.number().int().nonnegative(),
      toolCallId: z6.string().min(1),
      toolName: z6.string().min(1),
      args: z6.unknown().optional(),
    });
    subagentStartedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("subagent_started"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      subagentInvocationId: z6.string().min(1),
      subagentKind: z6.string().min(1),
      parentToolCallId: z6.string().min(1).optional(),
      parentConversationId: z6.string().min(1),
      parentSessionId: z6.string().min(1).optional(),
      transcriptRef: transcriptRefSchema,
      historyMode: z6.literal("shared"),
      modelId: z6.string().min(1).optional(),
      reasoningLevel: z6.string().min(1).optional(),
      createdAtMs: z6.number().int().nonnegative(),
    });
    subagentEndedEntrySchema = z6.object({
      schemaVersion: schemaVersionSchema,
      type: z6.literal("subagent_ended"),
      sessionId: z6.string().min(1).default(INITIAL_SESSION_ID),
      subagentInvocationId: z6.string().min(1),
      outcome: z6.union([
        z6.literal("success"),
        z6.literal("error"),
        z6.literal("aborted"),
      ]),
      errorCode: z6.string().min(1).optional(),
      transcriptEndMessageIndex: z6.number().int().nonnegative().optional(),
      transcriptStartMessageIndex: z6.number().int().nonnegative().optional(),
      createdAtMs: z6.number().int().nonnegative(),
    });
    sessionLogEntrySchema = z6.discriminatedUnion("type", [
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
    contextProvenance = unattributedContextProvenance;
  },
});

// packages/junior/src/chat/model-profile.ts
import { z as z7 } from "zod";
var modelProfileSchema;
var init_model_profile = __esm({
  "packages/junior/src/chat/model-profile.ts"() {
    "use strict";
    modelProfileSchema = z7.string().regex(/^[a-z][a-z0-9_-]*$/);
  },
});

// packages/junior/src/chat/conversations/history.ts
import { z as z8 } from "zod";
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
    piMessageStepEntrySchema = z8.object({
      type: z8.literal("pi_message"),
      schemaVersion: z8.number().int().optional(),
      message: piMessageSchema,
      provenance: piMessageProvenanceSchema.optional(),
    });
    contextEpochStartedEntrySchema = z8.union([
      z8
        .object({
          type: z8.literal("context_epoch_started"),
          reason: z8.literal("initial"),
          modelProfile: z8.literal("standard"),
          modelId: z8.string().min(1),
        })
        .strict(),
      z8
        .object({
          type: z8.literal("context_epoch_started"),
          reason: z8.literal("handoff"),
          modelProfile: handoffModelProfileSchema,
          modelId: z8.string().min(1),
        })
        .strict(),
      z8
        .object({
          type: z8.literal("context_epoch_started"),
          reason: z8.union([z8.literal("compaction"), z8.literal("rollback")]),
          // TODO(v0.97.0): Remove support for deployed compaction/rollback markers
          // without model bindings after those rows pass the retention horizon.
          modelProfile: z8.undefined().optional(),
          modelId: z8.undefined().optional(),
        })
        .strict(),
      z8
        .object({
          type: z8.literal("context_epoch_started"),
          reason: z8.union([z8.literal("compaction"), z8.literal("rollback")]),
          modelProfile: modelProfileSchema,
          modelId: z8.string().min(1),
        })
        .strict(),
    ]);
    piMessageStepSchema = z8
      .object({
        message: piMessageSchema,
        createdAtMs: z8.number().finite(),
        provenance: piMessageProvenanceSchema.optional(),
      })
      .strict();
    contextEpochStartSchema = z8.discriminatedUnion("reason", [
      z8
        .object({
          reason: z8.literal("initial"),
          modelProfile: z8.literal("standard"),
          modelId: z8.string().min(1),
          messages: z8.array(piMessageStepSchema),
        })
        .strict(),
      z8
        .object({
          reason: z8.literal("handoff"),
          modelProfile: handoffModelProfileSchema,
          modelId: z8.string().min(1),
          messages: z8.array(piMessageStepSchema),
        })
        .strict(),
      z8
        .object({
          reason: z8.union([z8.literal("compaction"), z8.literal("rollback")]),
          modelProfile: modelProfileSchema,
          modelId: z8.string().min(1),
          messages: z8.array(piMessageStepSchema),
        })
        .strict(),
    ]);
    mcpProviderConnectedEntrySchema2 = z8.object({
      type: z8.literal("mcp_provider_connected"),
      provider: z8.string().min(1),
    });
    authorizationKindSchema2 = z8.union([
      z8.literal("plugin"),
      z8.literal("mcp"),
    ]);
    authorizationRequestedEntrySchema2 = z8.object({
      type: z8.literal("authorization_requested"),
      kind: authorizationKindSchema2,
      provider: z8.string().min(1),
      actorId: z8.string().min(1),
      authorizationId: z8.string().min(1),
      delivery: z8.union([
        z8.literal("private_link_sent"),
        z8.literal("private_link_reused"),
      ]),
    });
    authorizationCompletedEntrySchema2 = z8.object({
      type: z8.literal("authorization_completed"),
      kind: authorizationKindSchema2,
      provider: z8.string().min(1),
      actorId: z8.string().min(1),
      authorizationId: z8.string().min(1),
    });
    toolExecutionStartedEntrySchema2 = z8.object({
      type: z8.literal("tool_execution_started"),
      toolCallId: z8.string().min(1),
      toolName: z8.string().min(1),
      args: z8.unknown().optional(),
    });
    visibleContextCompactedEntrySchema = z8.object({
      type: z8.literal("visible_context_compacted"),
      compactions: z8.array(
        z8.object({
          coveredMessageIds: z8.array(z8.string()),
          createdAtMs: z8.number(),
          id: z8.string().min(1),
          summary: z8.string(),
        }),
      ),
    });
    subagentStartedEntrySchema2 = z8
      .object({
        type: z8.literal("subagent_started"),
        subagentInvocationId: z8.string().min(1),
        subagentKind: z8.string().min(1),
        modelId: z8.string().min(1).optional(),
        parentToolCallId: z8.string().min(1).optional(),
        reasoningLevel: z8.string().min(1).optional(),
        childConversationId: z8.string().min(1),
        historyMode: z8.union([z8.literal("isolated"), z8.literal("shared")]),
      })
      .strict();
    subagentEndedEntrySchema2 = z8.object({
      type: z8.literal("subagent_ended"),
      subagentInvocationId: z8.string().min(1),
      outcome: z8.union([
        z8.literal("success"),
        z8.literal("error"),
        z8.literal("aborted"),
      ]),
      errorCode: z8.string().min(1).optional(),
    });
    appendableAgentStepEntrySchema = z8.union([
      piMessageStepEntrySchema,
      mcpProviderConnectedEntrySchema2,
      authorizationRequestedEntrySchema2,
      authorizationCompletedEntrySchema2,
      toolExecutionStartedEntrySchema2,
      visibleContextCompactedEntrySchema,
      subagentStartedEntrySchema2,
      subagentEndedEntrySchema2,
    ]);
    agentStepEntrySchema = z8.union([
      appendableAgentStepEntrySchema,
      contextEpochStartedEntrySchema,
    ]);
    newAgentStepSchema = z8
      .object({
        entry: appendableAgentStepEntrySchema,
        createdAtMs: z8.number().finite(),
      })
      .strict();
  },
});

// packages/junior/src/chat/conversations/sql/conversation-row.ts
import { sql as sql6 } from "drizzle-orm";
async function ensureConversationRow(executor, conversationId, atMs) {
  const at = new Date(atMs);
  await executor
    .db()
    .insert(juniorConversations)
    .values({
      conversationId,
      createdAt: at,
      lastActivityAt: at,
      updatedAt: at,
      executionStatus: "idle",
    })
    .onConflictDoUpdate({
      target: juniorConversations.conversationId,
      set: {
        lastActivityAt: sql6`greatest(${juniorConversations.lastActivityAt}, excluded.last_activity_at)`,
        updatedAt: sql6`greatest(${juniorConversations.updatedAt}, excluded.updated_at)`,
        transcriptPurgedAt: null,
      },
    });
}
var init_conversation_row = __esm({
  "packages/junior/src/chat/conversations/sql/conversation-row.ts"() {
    "use strict";
    init_schema();
  },
});

// packages/junior/src/chat/conversations/sql/history.ts
import { and as and3, asc as asc2, eq as eq3, sql as sql7 } from "drizzle-orm";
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
    payload,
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
function createSqlAgentStepStore(executor) {
  return new SqlAgentStepStore(executor);
}
var SqlAgentStepStore;
var init_history2 = __esm({
  "packages/junior/src/chat/conversations/sql/history.ts"() {
    "use strict";
    init_history();
    init_conversation_row();
    init_schema();
    SqlAgentStepStore = class {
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
          const cursor = await this.readCursor(conversationId);
          const contextEpoch = cursor.maxEpoch ?? 0;
          let seq = cursor.nextSeq;
          const rows = parsed.map((step) =>
            insertFromStep(conversationId, seq++, contextEpoch, step),
          );
          await this.executor.db().insert(juniorAgentSteps).values(rows);
        });
      }
      async startEpoch(conversationId, opts) {
        const parsed = contextEpochStartSchema.parse(opts);
        await this.executor.transaction(async () => {
          await ensureConversationRow(
            this.executor,
            conversationId,
            Date.now(),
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
          await this.executor.db().insert(juniorAgentSteps).values(rows);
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
          .from(juniorAgentSteps)
          .where(
            and3(
              eq3(juniorAgentSteps.conversationId, conversationId),
              eq3(juniorAgentSteps.contextEpoch, cursor.maxEpoch),
            ),
          )
          .orderBy(asc2(juniorAgentSteps.seq));
        return rows.map(stepFromRow);
      }
      async loadHistory(conversationId) {
        const rows = await this.executor
          .db()
          .select()
          .from(juniorAgentSteps)
          .where(eq3(juniorAgentSteps.conversationId, conversationId))
          .orderBy(asc2(juniorAgentSteps.seq));
        return rows.map(stepFromRow);
      }
      /** Read the next `seq` and current highest epoch for one conversation. */
      async readCursor(conversationId) {
        const rows = await this.executor
          .db()
          .select({
            maxSeq: sql7`max(${juniorAgentSteps.seq})`,
            maxEpoch: sql7`max(${juniorAgentSteps.contextEpoch})`,
          })
          .from(juniorAgentSteps)
          .where(eq3(juniorAgentSteps.conversationId, conversationId));
        const maxSeq = rows[0]?.maxSeq;
        const maxEpoch = rows[0]?.maxEpoch;
        return {
          maxEpoch:
            maxEpoch === null || maxEpoch === void 0 ? null : Number(maxEpoch),
          nextSeq:
            maxSeq === null || maxSeq === void 0 ? 0 : Number(maxSeq) + 1,
        };
      }
    };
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
function messageFromRow(row) {
  return {
    conversationId: row.conversationId,
    messageId: row.messageId,
    role: row.role,
    text: row.text,
    createdAtMs: row.createdAt.getTime(),
    ...(row.authorIdentityId ? { authorIdentityId: row.authorIdentityId } : {}),
    ...(row.meta ? { meta: row.meta } : {}),
    ...(row.repliedAt ? { repliedAtMs: row.repliedAt.getTime() } : {}),
  };
}
function createSqlConversationMessageStore(executor) {
  return new SqlConversationMessageStore(executor);
}
var SqlConversationMessageStore;
var init_messages2 = __esm({
  "packages/junior/src/chat/conversations/sql/messages.ts"() {
    "use strict";
    init_conversation_row();
    init_schema();
    SqlConversationMessageStore = class {
      constructor(executor) {
        this.executor = executor;
      }
      executor;
      async record(conversationId, messages) {
        if (messages.length === 0) {
          return;
        }
        const newestCreatedAtMs = Math.max(
          ...messages.map((message) => message.createdAtMs),
        );
        await this.executor.transaction(async () => {
          await ensureConversationRow(
            this.executor,
            conversationId,
            newestCreatedAtMs,
          );
          await this.executor
            .db()
            .insert(juniorConversationMessages)
            .values(
              messages.map((message) => ({
                conversationId,
                messageId: message.messageId,
                role: message.role,
                authorIdentityId: message.authorIdentityId ?? null,
                text: message.text,
                meta: message.meta ?? null,
                repliedAt: null,
                createdAt: new Date(message.createdAtMs),
              })),
            )
            .onConflictDoUpdate({
              target: [
                juniorConversationMessages.conversationId,
                juniorConversationMessages.messageId,
              ],
              set: {
                meta: sql8`nullif(coalesce(${juniorConversationMessages.meta}, '{}'::jsonb) || coalesce(excluded.meta, '{}'::jsonb), '{}'::jsonb)`,
              },
            });
        });
      }
      async markReplied(conversationId, messageId, repliedAtMs) {
        await this.executor
          .db()
          .update(juniorConversationMessages)
          .set({
            repliedAt: sql8`coalesce(${juniorConversationMessages.repliedAt}, ${new Date(repliedAtMs)})`,
          })
          .where(
            and4(
              eq4(juniorConversationMessages.conversationId, conversationId),
              eq4(juniorConversationMessages.messageId, messageId),
              isNull2(juniorConversationMessages.repliedAt),
            ),
          );
      }
      async list(conversationId, opts = {}) {
        const query = this.executor
          .db()
          .select()
          .from(juniorConversationMessages)
          .where(eq4(juniorConversationMessages.conversationId, conversationId))
          .orderBy(
            asc3(juniorConversationMessages.createdAt),
            asc3(juniorConversationMessages.messageId),
          );
        const rows =
          opts.limit === void 0
            ? await query
            : await query.limit(Math.max(0, opts.limit));
        return rows.map(messageFromRow);
      }
    };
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
      CONSOLE_PRIORITY_KEYS.map((key3, index6) => [key3, index6]),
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
import { z as z9 } from "zod";
var slackMessageEnvelopeSchema,
  rawSlackMessageSchema,
  nestedRawSlackMessageSchema;
var init_context = __esm({
  "packages/junior/src/chat/slack/context.ts"() {
    "use strict";
    init_coerce();
    init_ids();
    init_timestamp();
    slackMessageEnvelopeSchema = z9.object({
      raw: z9.unknown().optional(),
    });
    rawSlackMessageSchema = z9.object({
      channel: z9.unknown().optional(),
      message: z9.unknown().optional(),
      team: z9.unknown().optional(),
      team_id: z9.unknown().optional(),
      thread_ts: z9.unknown().optional(),
      ts: z9.unknown().optional(),
      user_team: z9.unknown().optional(),
    });
    nestedRawSlackMessageSchema = z9.object({
      ts: z9.unknown().optional(),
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
function unescapeXml(value) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&gt;", ">")
    .replaceAll("&lt;", "<")
    .replaceAll("&amp;", "&");
}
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
function toStoredConversationMessage(message) {
  const meta = {};
  if (message.author) {
    meta.author = message.author;
  }
  const { replied, ...restMeta } = message.meta ?? {};
  Object.assign(meta, restMeta);
  if (replied === false) {
    meta.replied = false;
  }
  return {
    messageId: message.id,
    role: message.role,
    text: message.text,
    ...(Object.keys(meta).length > 0 ? { meta } : {}),
    createdAtMs: message.createdAtMs,
  };
}
var init_visible_messages = __esm({
  "packages/junior/src/chat/conversations/visible-messages.ts"() {
    "use strict";
    init_db();
    init_visible_compactions();
    init_conversation_memory();
  },
});

// packages/junior/src/chat/conversations/legacy-advisor-session.ts
import { z as z10 } from "zod";
function key2(conversationId) {
  return `junior:${conversationId}:advisor_session`;
}
function createLegacyAdvisorSessionReader() {
  return {
    load: async (conversationId) => {
      const stateAdapter2 = getStateAdapter();
      await stateAdapter2.connect();
      return legacyAdvisorMessagesSchema.parse(
        structuredClone((await stateAdapter2.get(key2(conversationId))) ?? []),
      );
    },
  };
}
var legacyAdvisorMessagesSchema;
var init_legacy_advisor_session = __esm({
  "packages/junior/src/chat/conversations/legacy-advisor-session.ts"() {
    "use strict";
    init_messages();
    init_adapter();
    legacyAdvisorMessagesSchema = z10.array(piMessageSchema);
  },
});

// packages/junior/src/chat/conversations/sql/legacy-history-import.ts
import { eq as eq6, sql as sql10 } from "drizzle-orm";
function importedAdvisorChildConversationId(parentConversationId) {
  return `advisor:${parentConversationId}`;
}
function epochFromSessionId(sessionId) {
  const match = /^session_(\d+)$/.exec(sessionId);
  return match ? Number(match[1]) : 0;
}
function messageTimestampMs(message) {
  const timestamp2 = message.timestamp;
  return typeof timestamp2 === "number" ? timestamp2 : void 0;
}
function readAdvisorRequest(text7) {
  if (
    !text7.startsWith(ADVISOR_TASK_OPEN) ||
    !text7.endsWith(ADVISOR_CONTEXT_CLOSE)
  ) {
    return void 0;
  }
  const taskEnd = text7.indexOf(ADVISOR_TASK_CLOSE, ADVISOR_TASK_OPEN.length);
  if (taskEnd < 0) {
    return void 0;
  }
  const contextStart = taskEnd + ADVISOR_TASK_CLOSE.length + 2;
  if (!text7.startsWith(ADVISOR_CONTEXT_OPEN, contextStart)) {
    return void 0;
  }
  const task = text7.slice(ADVISOR_TASK_OPEN.length, taskEnd);
  const context = text7.slice(
    contextStart + ADVISOR_CONTEXT_OPEN.length,
    -ADVISOR_CONTEXT_CLOSE.length,
  );
  return `${unescapeXml(task)}

Executor context:
${unescapeXml(context)}`;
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
    const text7 = readAdvisorRequest(part.text);
    if (text7 === void 0) {
      return part;
    }
    changed = true;
    return { ...part, text: text7 };
  });
  return changed ? { ...record, content } : message;
}
function piEntryProvenance(entry) {
  if (entry.provenance) {
    return entry.provenance;
  }
  if (entry.actor) {
    return legacyActorProvenance(entry.actor);
  }
  return contextProvenance;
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
    const epoch = epochFromSessionId(entry.sessionId ?? INITIAL_SESSION_ID2);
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
          entry.provenance ?? entry.messages.map(() => contextProvenance);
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
        entry.messages.forEach((message, index6) => {
          push(
            epoch,
            {
              type: "pi_message",
              message,
              provenance: provenance[index6],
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
      entry: { type: "pi_message", message, provenance: contextProvenance },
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
    payload,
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
            transcriptPurgedAt: juniorConversations.transcriptPurgedAt,
          })
          .from(juniorConversations)
          .where(eq6(juniorConversations.conversationId, args.conversationId))
          .for("update");
        if (conversations[0]?.transcriptPurgedAt) {
          return false;
        }
        const existing = await db
          .select({ seq: juniorAgentSteps.seq })
          .from(juniorAgentSteps)
          .where(eq6(juniorAgentSteps.conversationId, args.conversationId))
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
            .insert(juniorConversationMessages)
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
                juniorConversationMessages.conversationId,
                juniorConversationMessages.messageId,
              ],
              set: {
                meta: sql10`nullif(coalesce(${juniorConversationMessages.meta}, '{}'::jsonb) || coalesce(excluded.meta, '{}'::jsonb), '{}'::jsonb)`,
                repliedAt: sql10`coalesce(${juniorConversationMessages.repliedAt}, excluded.replied_at)`,
              },
            });
        }
        if (args.steps.length > 0) {
          await db
            .insert(juniorAgentSteps)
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
              .insert(juniorAgentSteps)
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
    .insert(juniorConversations)
    .values({
      conversationId,
      schemaVersion: 1,
      createdAt,
      lastActivityAt,
      updatedAt: lastActivityAt,
      executionStatus: "idle",
    })
    .onConflictDoUpdate({
      target: juniorConversations.conversationId,
      set: {
        createdAt: sql10`least(${juniorConversations.createdAt}, excluded.created_at)`,
        lastActivityAt: sql10`greatest(${juniorConversations.lastActivityAt}, excluded.last_activity_at)`,
        updatedAt: sql10`greatest(${juniorConversations.updatedAt}, excluded.updated_at)`,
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
    .insert(juniorConversations)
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
      target: juniorConversations.conversationId,
      set: {
        parentConversationId: sql10`coalesce(${juniorConversations.parentConversationId}, excluded.parent_conversation_id)`,
        createdAt: sql10`least(${juniorConversations.createdAt}, excluded.created_at)`,
        lastActivityAt: sql10`greatest(${juniorConversations.lastActivityAt}, excluded.last_activity_at)`,
        updatedAt: sql10`greatest(${juniorConversations.updatedAt}, excluded.updated_at)`,
      },
    });
}
var INITIAL_SESSION_ID2,
  ADVISOR_TASK_OPEN,
  ADVISOR_TASK_CLOSE,
  ADVISOR_CONTEXT_OPEN,
  ADVISOR_CONTEXT_CLOSE;
var init_legacy_history_import = __esm({
  "packages/junior/src/chat/conversations/sql/legacy-history-import.ts"() {
    "use strict";
    init_xml();
    init_session_log();
    init_history();
    init_schema();
    INITIAL_SESSION_ID2 = "session_0";
    ADVISOR_TASK_OPEN = "<advisor-task>\n";
    ADVISOR_TASK_CLOSE = "\n</advisor-task>";
    ADVISOR_CONTEXT_OPEN = "<executor-context>\n";
    ADVISOR_CONTEXT_CLOSE = "\n</executor-context>";
  },
});

// packages/junior/src/chat/conversations/legacy-import.ts
import { isDeepStrictEqual } from "node:util";
import { eq as eq7 } from "drizzle-orm";
import { z as z11 } from "zod";
async function loadThreadStateSnapshot(conversationId) {
  const stateAdapter2 = getStateAdapter();
  await stateAdapter2.connect();
  const raw = await stateAdapter2.get(`thread-state:${conversationId}`);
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
    const timestamp2 = message.timestamp;
    if (typeof timestamp2 === "number") {
      candidates.push(timestamp2);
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
    : await readSessionLogEntries({ conversationId });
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
        deps.advisorSessionStore ?? createLegacyAdvisorSessionReader()
      ).load(conversationId)
    : [];
  const intrinsic = intrinsicTimestamps(entries, visible, compactions);
  for (const message of advisorMessages) {
    const timestamp2 = message.timestamp;
    if (typeof timestamp2 === "number") {
      intrinsic.push(timestamp2);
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
      const projected = toStoredConversationMessage(message);
      return (
        existingMessage !== void 0 &&
        Object.entries(projected.meta ?? {}).every(([key3, value]) =>
          isDeepStrictEqual(existingMessage.meta?.[key3], value),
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
    ...toStoredConversationMessage(message),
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
    legacyVisibleMessageSchema = z11.object({
      id: z11.string(),
      role: z11.enum(["user", "assistant", "system"]),
      text: z11.string(),
      createdAtMs: z11.number().finite(),
      author: z11.object({}).passthrough().optional(),
      meta: z11.object({}).passthrough().optional(),
    });
    legacyCompactionSchema = z11.object({
      coveredMessageIds: z11.array(z11.string()),
      createdAtMs: z11.number().finite(),
      id: z11.string(),
      summary: z11.string(),
    });
    legacyThreadStateSnapshotSchema = z11.object({
      conversation: z11
        .object({
          compactions: z11.array(legacyCompactionSchema).optional(),
          messages: z11.array(legacyVisibleMessageSchema).optional(),
          stats: z11
            .object({ updatedAtMs: z11.number().finite().optional() })
            .passthrough()
            .optional(),
        })
        .passthrough()
        .optional(),
    });
  },
});

// packages/junior/src/cli/upgrade/migrations/conversations-history-sql.ts
init_config();
init_legacy_import();
init_messages2();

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
function now() {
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
function emptyConversation(args) {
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
  const startedAtMs = now();
  let lock;
  while (true) {
    lock = await state.acquireLock(
      indexLockKey(indexKey),
      CONVERSATION_INDEX_LOCK_TTL_MS,
    );
    if (lock) {
      break;
    }
    if (now() - startedAtMs >= CONVERSATION_INDEX_LOCK_WAIT_MS) {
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
      const key3 = redisIndexKey(args.indexKey);
      const limit = args.limit;
      const offset = Math.max(0, args.offset ?? 0);
      if (limit === 0) {
        return [];
      }
      const values =
        args.scoreMax !== void 0
          ? await client.sendCommand([
              "ZRANGEBYSCORE",
              key3,
              "-inf",
              String(args.scoreMax),
              "WITHSCORES",
              ...(limit !== void 0 || offset > 0
                ? ["LIMIT", String(offset), String(limit ?? 1e9)]
                : []),
            ])
          : await client.sendCommand([
              args.order === "asc" ? "ZRANGE" : "ZREVRANGE",
              key3,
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
      const key3 = redisIndexKey(args.indexKey);
      if (args.indexKey === CONVERSATION_BY_ACTIVITY_INDEX_KEY) {
        await client.sendCommand([
          "EVAL",
          upsertBoundedActivityScript,
          "1",
          key3,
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
          key3,
          String(args.score),
          args.conversationId,
        ]);
        await client.sendCommand([
          "PEXPIRE",
          key3,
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
  const startedAtMs = now();
  while (true) {
    const lock = await state.acquireLock(
      mutationLockKey(conversationId),
      CONVERSATION_MUTATION_LOCK_TTL_MS,
    );
    if (lock) {
      return lock;
    }
    if (now() - startedAtMs >= CONVERSATION_MUTATION_WAIT_MS) {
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
function assertSameConversationDestination(args) {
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
  const nowMs = args.nowMs ?? now();
  const activityAtMs = args.activityAtMs ?? nowMs;
  await withConversationMutation(args, async (state, lock) => {
    const existing = await readConversation(state, args.conversationId);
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

// packages/junior/src/cli/upgrade/migrations/conversations-history-sql.ts
init_executor();
var HISTORY_BACKFILL_LIMIT = 1e4;
async function migrateConversationHistoryToSql(context, options = {}) {
  const source = createStateConversationStore(context.stateAdapter);
  const sessionLogStore = options.sessionLogStore ?? {
    read: async ({ conversationId }) => {
      const entries = await context.stateAdapter.get(
        `${AGENT_SESSION_LOG_PREFIX}:${conversationId}`,
      );
      return Array.isArray(entries) ? entries.map(decode) : [];
    },
    append: async () => {},
  };
  let executor = options.executor;
  let closeExecutor;
  if (!executor) {
    const { sql: sql11 } = getChatConfig();
    executor = createJuniorSqlExecutor({
      connectionString: sql11.databaseUrl,
      driver: sql11.driver,
    });
    closeExecutor = () => executor.close();
  }
  const limit = Math.max(1, options.batchSize ?? HISTORY_BACKFILL_LIMIT);
  try {
    const messageStore = createSqlConversationMessageStore(executor);
    const conversations = await source.listByActivity({ limit });
    let migrated = 0;
    let existing = 0;
    for (const conversation of conversations) {
      const snapshot = options.loadVisibleMessages
        ? void 0
        : await (async () => {
            const raw = await context.stateAdapter.get(
              `thread-state:${conversation.conversationId}`,
            );
            if (!raw) {
              return { compactions: [], messages: [] };
            }
            const stored =
              legacyThreadStateSnapshotSchema.parse(raw).conversation;
            return {
              compactions: stored?.compactions ?? [],
              messages: stored?.messages ?? [],
            };
          })();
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
            options.loadVisibleMessages ?? (async () => snapshot.messages),
          legacyCompactions: options.legacyCompactions ?? snapshot.compactions,
        },
      );
      if (result.imported) {
        migrated += 1;
      } else {
        existing += 1;
      }
    }
    return {
      existing,
      migrated,
      missing: 0,
      scanned: conversations.length,
    };
  } finally {
    await closeExecutor?.();
  }
}

// ../../../../../../private/tmp/0007_conversation_history_to_sql-entry.ts
var migration = {
  apiVersion: 1,
  async up(context) {
    return await migrateConversationHistoryToSql(
      { stateAdapter: context.state, io: { info: context.log } },
      { executor: context.sql },
    );
  },
};
var conversation_history_to_sql_entry_default = migration;
export {
  conversation_history_to_sql_entry_default as default,
  migrateConversationHistoryToSql,
};
