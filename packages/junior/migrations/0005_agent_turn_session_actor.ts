// @ts-nocheck -- frozen migration capsule; do not refactor against current Junior internals.
/* eslint-disable no-unused-vars */

// packages/junior/src/cli/upgrade/migrations/agent-turn-session-actor.ts
import { THREAD_STATE_TTL_MS } from "chat";

// packages/junior/src/chat/coerce.ts
function toOptionalString(value) {
  return typeof value === "string" && value.trim() ? value : void 0;
}
function isRecord(value) {
  return typeof value === "object" && value !== null;
}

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

// packages/junior/src/cli/upgrade/migrations/agent-turn-session-actor.ts
var AGENT_TURN_SESSION_PREFIX = "junior:agent_turn_session";
var AGENT_TURN_SESSION_INDEX_KEY = `${AGENT_TURN_SESSION_PREFIX}:index`;
var AGENT_TURN_SESSION_INDEX_MAX_LENGTH = 5e3;
var REDIS_SCAN_COUNT = 500;
function conversationIndexKey(conversationId) {
  return `${AGENT_TURN_SESSION_PREFIX}:conversation:${conversationId}:index`;
}
function sessionRecordKey(conversationId, sessionId) {
  return `${AGENT_TURN_SESSION_PREFIX}:${conversationId}:${sessionId}`;
}
function logicalConversationIndexPrefix() {
  const prefix = getChatConfig().state.keyPrefix;
  return [
    ...(prefix ? [prefix] : []),
    `${AGENT_TURN_SESSION_PREFIX}:conversation:`,
  ].join(":");
}
function conversationIdFromRedisListKey(key) {
  const marker = `:list:${logicalConversationIndexPrefix()}`;
  const markerIndex = key.indexOf(marker);
  if (markerIndex < 0 || !key.endsWith(":index")) {
    return void 0;
  }
  return toOptionalString(
    key.slice(markerIndex + marker.length, -":index".length),
  );
}
async function discoverRedisConversationIds(redisStateAdapter) {
  const client = redisStateAdapter?.getClient();
  if (!client) {
    return [];
  }
  const conversationIds = /* @__PURE__ */ new Set();
  const match = `*:list:${logicalConversationIndexPrefix()}*:index`;
  let cursor = "0";
  do {
    const reply = await client.sendCommand([
      "SCAN",
      cursor,
      "MATCH",
      match,
      "COUNT",
      String(REDIS_SCAN_COUNT),
    ]);
    if (
      !Array.isArray(reply) ||
      reply.length !== 2 ||
      (typeof reply[0] !== "string" && typeof reply[0] !== "number") ||
      !Array.isArray(reply[1])
    ) {
      throw new Error(
        "Unexpected Redis SCAN response while migrating turn sessions",
      );
    }
    cursor = String(reply[0]);
    for (const key of reply[1]) {
      if (typeof key !== "string") {
        continue;
      }
      const conversationId = conversationIdFromRedisListKey(key);
      if (conversationId) {
        conversationIds.add(conversationId);
      }
    }
  } while (cursor !== "0");
  return [...conversationIds];
}
function migrateRequesterToActor(value) {
  if (!isRecord(value) || value.requester === void 0) {
    return { changed: false, value };
  }
  const { requester, ...record } = value;
  return {
    changed: true,
    value: {
      ...record,
      ...(record.actor === void 0 ? { actor: requester } : {}),
    },
  };
}
async function rewriteList(args) {
  const values = await args.stateAdapter.getList(args.key);
  const migrated = values.map(migrateRequesterToActor);
  const changed = migrated.filter((entry) => entry.changed).length;
  if (changed === 0) {
    return { migrated: 0, values };
  }
  await args.stateAdapter.delete(args.key);
  for (const entry of migrated) {
    await args.stateAdapter.appendToList(args.key, entry.value, {
      ...(args.maxLength !== void 0 ? { maxLength: args.maxLength } : {}),
      ttlMs: THREAD_STATE_TTL_MS,
    });
  }
  return { migrated: changed, values: migrated.map((entry) => entry.value) };
}
async function migrateSessionRecord(args) {
  const key = sessionRecordKey(args.conversationId, args.sessionId);
  const existing = await args.stateAdapter.get(key);
  if (existing === void 0) {
    return "missing";
  }
  const migrated = migrateRequesterToActor(existing);
  if (!migrated.changed) {
    return "existing";
  }
  await args.stateAdapter.set(key, migrated.value, THREAD_STATE_TTL_MS);
  return "migrated";
}
async function migrateAgentTurnSessionActor(context) {
  const result = {
    existing: 0,
    migrated: 0,
    missing: 0,
    scanned: 0,
  };
  const global = await rewriteList({
    key: AGENT_TURN_SESSION_INDEX_KEY,
    maxLength: AGENT_TURN_SESSION_INDEX_MAX_LENGTH,
    stateAdapter: context.stateAdapter,
  });
  result.scanned += global.values.length;
  result.migrated += global.migrated;
  const conversations = /* @__PURE__ */ new Set();
  const sessions = /* @__PURE__ */ new Set();
  for (const conversationId of await discoverRedisConversationIds(
    context.redisStateAdapter,
  )) {
    conversations.add(conversationId);
  }
  for (const value of global.values) {
    if (!isRecord(value)) {
      continue;
    }
    const conversationId = toOptionalString(value.conversationId);
    const sessionId = toOptionalString(value.sessionId);
    if (!conversationId) {
      continue;
    }
    conversations.add(conversationId);
    if (sessionId) {
      sessions.add(`${conversationId}\0${sessionId}`);
    }
  }
  for (const conversationId of conversations) {
    const conversation = await rewriteList({
      key: conversationIndexKey(conversationId),
      stateAdapter: context.stateAdapter,
    });
    result.scanned += conversation.values.length;
    result.migrated += conversation.migrated;
    for (const value of conversation.values) {
      if (!isRecord(value)) {
        continue;
      }
      const sessionId = toOptionalString(value.sessionId);
      if (sessionId) {
        sessions.add(`${conversationId}\0${sessionId}`);
      }
    }
  }
  for (const session of sessions) {
    const separator = session.indexOf("\0");
    const conversationId = session.slice(0, separator);
    const sessionId = session.slice(separator + 1);
    result.scanned += 1;
    const status = await migrateSessionRecord({
      conversationId,
      sessionId,
      stateAdapter: context.stateAdapter,
    });
    if (status === "migrated") {
      result.migrated += 1;
    } else if (status === "existing") {
      result.existing += 1;
    } else {
      result.missing += 1;
    }
  }
  return result;
}

// ../../../../../../private/tmp/0004_agent_turn_session_actor-entry.ts
var migration = {
  apiVersion: 1,
  async up(context) {
    return await migrateAgentTurnSessionActor({
      stateAdapter: context.state,
      redisStateAdapter: context.redis
        ? { getClient: () => ({ sendCommand: context.redis.sendCommand }) }
        : void 0,
      io: { info: context.log },
    });
  },
};
var agent_turn_session_actor_entry_default = migration;
export {
  agent_turn_session_actor_entry_default as default,
  migrateAgentTurnSessionActor,
};
