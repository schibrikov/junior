// @ts-nocheck -- frozen migration capsule; do not refactor against current Junior internals.
/* eslint-disable no-unused-vars */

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

// packages/junior/src/chat/destination.ts
import { destinationSchema } from "@sentry/junior-plugin-api";

// packages/junior/src/chat/slack/ids.ts
import { z as z2 } from "zod";

// packages/junior/src/chat/slack/timestamp.ts
import { z } from "zod";
var slackMessageTsSchema = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d+)?$/)
  .brand();

// packages/junior/src/chat/slack/ids.ts
var slackChannelIdSchema = z2
  .string()
  .regex(/^[CDG][A-Z0-9]+$/)
  .brand();
var slackTeamIdSchema = z2
  .string()
  .regex(/^T[A-Z0-9]+$/)
  .brand();
var slackUserIdSchema = z2
  .string()
  .regex(/^[UW][A-Z0-9]+$/)
  .brand();
function parseSlackTeamId(value) {
  if (typeof value !== "string") return void 0;
  const parsed = slackTeamIdSchema.safeParse(value.trim());
  return parsed.success ? parsed.data : void 0;
}

// packages/junior/src/chat/destination.ts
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

// packages/junior/src/chat/state/conversation.ts
function defaultConversationState() {
  const nowMs = Date.now();
  return {
    schemaVersion: 1,
    messages: [],
    compactions: [],
    backfill: {},
    processing: {},
    stats: {
      estimatedContextTokens: 0,
      totalMessageCount: 0,
      compactedMessageCount: 0,
      updatedAtMs: nowMs,
    },
    vision: {
      byFileId: {},
    },
  };
}
function coercePendingAuthState(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const kind = value.kind;
  const provider = toOptionalString(value.provider);
  const actorId = toOptionalString(value.actorId);
  const authSessionId = toOptionalString(value.authSessionId);
  const scope = toOptionalString(value.scope);
  const sessionId = toOptionalString(value.sessionId);
  const linkSentAtMs = toOptionalNumber(value.linkSentAtMs);
  if (
    (kind !== "mcp" && kind !== "plugin") ||
    !provider ||
    !actorId ||
    (kind === "mcp" && !authSessionId) ||
    !sessionId ||
    typeof linkSentAtMs !== "number"
  ) {
    return void 0;
  }
  const base = {
    provider,
    actorId,
    ...(scope ? { scope } : {}),
    sessionId,
    linkSentAtMs,
  };
  return kind === "mcp" ? { ...base, authSessionId, kind } : { ...base, kind };
}
function coerceThreadConversationState(value) {
  if (!isRecord(value)) {
    return defaultConversationState();
  }
  const root = value;
  const rawConversation = isRecord(root.conversation) ? root.conversation : {};
  const base = defaultConversationState();
  const messages = [];
  const rawCompactions = Array.isArray(rawConversation.compactions)
    ? rawConversation.compactions
    : [];
  const compactions = [];
  for (const item of rawCompactions) {
    if (!isRecord(item)) continue;
    const id = toOptionalString(item.id);
    const summary = toOptionalString(item.summary);
    const createdAtMs = toOptionalNumber(item.createdAtMs);
    if (!id || !summary || !createdAtMs) continue;
    const coveredMessageIds = Array.isArray(item.coveredMessageIds)
      ? item.coveredMessageIds.filter(
          (entry) => typeof entry === "string" && entry.length > 0,
        )
      : [];
    compactions.push({
      id,
      summary,
      createdAtMs,
      coveredMessageIds,
    });
  }
  const rawBackfill = isRecord(rawConversation.backfill)
    ? rawConversation.backfill
    : {};
  const backfill = {
    completedAtMs: toOptionalNumber(rawBackfill.completedAtMs),
    source:
      rawBackfill.source === "recent_messages" ||
      rawBackfill.source === "thread_fetch"
        ? rawBackfill.source
        : void 0,
  };
  const rawProcessing = isRecord(rawConversation.processing)
    ? rawConversation.processing
    : {};
  const processing = {
    activeTurnId: toOptionalString(rawProcessing.activeTurnId),
    lastCompletedAtMs: toOptionalNumber(rawProcessing.lastCompletedAtMs),
    pendingAuth: coercePendingAuthState(rawProcessing.pendingAuth),
  };
  const rawStats = isRecord(rawConversation.stats) ? rawConversation.stats : {};
  const stats = {
    estimatedContextTokens:
      toOptionalNumber(rawStats.estimatedContextTokens) ??
      base.stats.estimatedContextTokens,
    totalMessageCount:
      toOptionalNumber(rawStats.totalMessageCount) ?? messages.length,
    compactedMessageCount:
      toOptionalNumber(rawStats.compactedMessageCount) ?? 0,
    updatedAtMs:
      toOptionalNumber(rawStats.updatedAtMs) ?? base.stats.updatedAtMs,
  };
  const rawVision = isRecord(rawConversation.vision)
    ? rawConversation.vision
    : {};
  const rawVisionByFileId = isRecord(rawVision.byFileId)
    ? rawVision.byFileId
    : {};
  const byFileId = {};
  for (const [fileId, value2] of Object.entries(rawVisionByFileId)) {
    if (typeof fileId !== "string" || fileId.trim().length === 0) continue;
    if (!isRecord(value2)) continue;
    const summary = toOptionalString(value2.summary);
    const analyzedAtMs = toOptionalNumber(value2.analyzedAtMs);
    if (!summary || !analyzedAtMs) continue;
    byFileId[fileId] = {
      summary,
      analyzedAtMs,
    };
  }
  return {
    schemaVersion: 1,
    messages,
    compactions,
    backfill,
    processing,
    stats,
    vision: {
      backfillCompletedAtMs: toOptionalNumber(rawVision.backfillCompletedAtMs),
      byFileId,
    },
  };
}

// packages/junior/src/chat/state/ttl.ts
var JUNIOR_THREAD_STATE_TTL_MS = 7 * 24 * 60 * 60 * 1e3;

// packages/junior/src/chat/actor.ts
import { z as z3 } from "zod";
import { actorSchema } from "@sentry/junior-plugin-api";
var exactStoredStringSchema = z3
  .string()
  .min(1)
  .refine((value) => value === value.trim());
var storedSlackActorSchema = z3
  .object({
    email: exactStoredStringSchema.optional(),
    fullName: exactStoredStringSchema.optional(),
    platform: z3.literal("slack").optional(),
    slackUserId: exactStoredStringSchema.optional(),
    slackUserName: exactStoredStringSchema.optional(),
    teamId: exactStoredStringSchema.optional(),
  })
  .strict();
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

// packages/junior/src/chat/state/adapter.ts
import { createMemoryState } from "@chat-adapter/state-memory";
import { createRedisState } from "@chat-adapter/state-redis";

// packages/junior/src/chat/state/locks.ts
var ACTIVE_LOCK_TTL_MS = 9e4;

// packages/junior/src/chat/state/adapter.ts
var ACTIVE_LOCK_HEARTBEAT_MS = 3e4;
var stateAdapter;
var redisStateAdapter;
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
  const text = toOptionalString(value.text);
  if (!text) {
    return void 0;
  }
  return {
    text,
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
  for (let index = 0; index < values.length; index += 2) {
    const conversationId = toOptionalString(values[index]);
    const score =
      typeof values[index + 1] === "number"
        ? values[index + 1]
        : Number(values[index + 1]);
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
  const index = await getConversationIndexStore(args.state);
  await index.upsert({
    conversationId: args.conversationId,
    indexKey: args.indexKey,
    score: args.score,
  });
}
async function removeIndexEntry(args) {
  const index = await getConversationIndexStore(args.state);
  await index.remove({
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
async function requestConversationWork(args) {
  const nowMs = args.nowMs ?? now();
  return await withConversationMutation(args, async (state, lock) => {
    const existing = await readConversation(state, args.conversationId);
    if (existing) {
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
      });
    const status = current.execution.lease ? "awaiting_resume" : "pending";
    await writeConversation(
      state,
      lock,
      withExecutionUpdate(
        {
          ...current,
          destination: current.destination ?? args.destination,
        },
        {
          ...current.execution,
          status,
        },
        nowMs,
      ),
    );
    return { status: existing === void 0 ? "created" : "updated" };
  });
}

// packages/junior/src/cli/upgrade/migrations/redis-conversation-state.ts
var CONVERSATION_PREFIX2 = "junior:conversation";
var CONVERSATION_SCHEMA_VERSION2 = 1;
var CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH2 = 1e4;
var CONVERSATION_BY_ACTIVITY_INDEX_KEY2 = `${CONVERSATION_PREFIX2}:by-activity`;
var CONVERSATION_ACTIVE_INDEX_KEY2 = `${CONVERSATION_PREFIX2}:active`;
var LEGACY_CONVERSATION_WORK_PREFIX = "junior:conversation-work";
var LEGACY_CONVERSATION_WORK_SCHEMA_VERSION = 1;
var LEGACY_CONVERSATION_WORK_INDEX_KEY = `${LEGACY_CONVERSATION_WORK_PREFIX}:index`;
var AGENT_TURN_SESSION_PREFIX = "junior:agent_turn_session";
var AGENT_TURN_SESSION_INDEX_KEY = `${AGENT_TURN_SESSION_PREFIX}:index`;
var THREAD_STATE_PREFIX = "thread-state";
function conversationKey2(conversationId) {
  return `${CONVERSATION_PREFIX2}:${conversationId}`;
}
function legacyConversationWorkKey(conversationId) {
  return `${LEGACY_CONVERSATION_WORK_PREFIX}:state:${conversationId}`;
}
function threadStateKey(conversationId) {
  return `${THREAD_STATE_PREFIX}:${conversationId}`;
}
function uniqueStrings2(values) {
  return [...new Set(values)];
}
function uniqueStringValues(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return uniqueStrings2(
    value
      .map((value2) => (typeof value2 === "string" ? value2 : void 0))
      .filter((value2) => Boolean(value2)),
  );
}
function normalizeSource2(value) {
  if (
    value === "api" ||
    value === "internal" ||
    value === "plugin" ||
    value === "scheduler" ||
    value === "slack"
  ) {
    return value;
  }
  return void 0;
}
function normalizeMetadata2(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  return value;
}
function normalizeInput2(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const text = toOptionalString(value.text);
  if (!text) {
    return void 0;
  }
  return {
    text,
    authorId: toOptionalString(value.authorId),
    attachments: Array.isArray(value.attachments)
      ? [...value.attachments]
      : void 0,
    metadata: normalizeMetadata2(value.metadata),
  };
}
function normalizeMessage2(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const conversationId = toOptionalString(value.conversationId);
  const inboundMessageId = toOptionalString(value.inboundMessageId);
  const source = normalizeSource2(value.source);
  const destination = parseDestination(value.destination);
  const createdAtMs = toOptionalNumber(value.createdAtMs);
  const receivedAtMs = toOptionalNumber(value.receivedAtMs);
  const input = normalizeInput2(value.input);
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
  };
}
function normalizeLegacyLease(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const token = toOptionalString(value.leaseToken);
  const acquiredAtMs = toOptionalNumber(value.acquiredAtMs);
  const lastCheckInAtMs = toOptionalNumber(value.lastCheckInAtMs);
  const expiresAtMs = toOptionalNumber(value.leaseExpiresAtMs);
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
function compareMessages2(left, right) {
  return (
    left.createdAtMs - right.createdAtMs ||
    left.receivedAtMs - right.receivedAtMs ||
    left.inboundMessageId.localeCompare(right.inboundMessageId)
  );
}
function normalizeLegacyConversation(conversationId, value) {
  if (
    !isRecord(value) ||
    value.schemaVersion !== LEGACY_CONVERSATION_WORK_SCHEMA_VERSION
  ) {
    return void 0;
  }
  const storedConversationId = toOptionalString(value.conversationId);
  const destination = parseDestination(value.destination);
  const updatedAtMs = toOptionalNumber(value.updatedAtMs);
  if (
    storedConversationId !== conversationId ||
    !destination ||
    typeof updatedAtMs !== "number"
  ) {
    return void 0;
  }
  const normalizedMessages = Array.isArray(value.messages)
    ? value.messages
        .map(normalizeMessage2)
        .filter((message) => Boolean(message))
    : [];
  if (
    normalizedMessages.some(
      (message) =>
        message.conversationId === conversationId &&
        !sameDestination(message.destination, destination),
    )
  ) {
    return void 0;
  }
  const messages = normalizedMessages
    .filter((message) => message.conversationId === conversationId)
    .sort(compareMessages2);
  const pendingMessages2 = messages.filter(
    (message) => message.injectedAtMs === void 0,
  );
  const lease = normalizeLegacyLease(value.lease);
  const needsRun = value.needsRun === true || pendingMessages2.length > 0;
  const status = lease
    ? value.needsRun === true
      ? "awaiting_resume"
      : "running"
    : needsRun
      ? "pending"
      : "idle";
  const messageTimes = messages.flatMap((message) => [
    message.createdAtMs,
    message.receivedAtMs,
  ]);
  const createdAtMs =
    messageTimes.length > 0 ? Math.min(...messageTimes) : updatedAtMs;
  const lastActivityAtMs =
    messageTimes.length > 0 ? Math.max(...messageTimes) : updatedAtMs;
  return {
    schemaVersion: CONVERSATION_SCHEMA_VERSION2,
    conversationId,
    createdAtMs,
    destination,
    lastActivityAtMs,
    source: messages[0]?.source,
    updatedAtMs,
    execution: {
      status,
      inboundMessageIds: uniqueStrings2(
        messages.map((message) => message.inboundMessageId),
      ),
      pendingCount: pendingMessages2.length,
      pendingMessages: pendingMessages2,
      ...(lease ? { lease } : {}),
      lastEnqueuedAtMs: toOptionalNumber(value.lastEnqueuedAtMs),
      updatedAtMs,
    },
  };
}
function mergeLegacyConversation(existing, legacy) {
  if (
    existing.destination &&
    legacy.destination &&
    !sameDestination(existing.destination, legacy.destination)
  ) {
    throw new Error(
      `Legacy conversation work destination does not match conversation ${existing.conversationId}`,
    );
  }
  const knownInboundIds = new Set(existing.execution.inboundMessageIds);
  const pendingMessages2 = [
    ...existing.execution.pendingMessages,
    ...legacy.execution.pendingMessages.filter(
      (message) => !knownInboundIds.has(message.inboundMessageId),
    ),
  ].sort(compareMessages2);
  const legacyIsRunnable = legacy.execution.status !== "idle";
  const existingIsIdle = existing.execution.status === "idle";
  const legacyLease =
    existingIsIdle && legacy.execution.lease
      ? { lease: legacy.execution.lease }
      : {};
  const legacyRunId =
    existingIsIdle && legacy.execution.runId
      ? { runId: legacy.execution.runId }
      : {};
  const legacyCheckpoint =
    existing.execution.lastCheckpointAtMs === void 0 &&
    legacy.execution.lastCheckpointAtMs !== void 0
      ? { lastCheckpointAtMs: legacy.execution.lastCheckpointAtMs }
      : {};
  const legacyEnqueue =
    existing.execution.lastEnqueuedAtMs === void 0 &&
    legacy.execution.lastEnqueuedAtMs !== void 0
      ? { lastEnqueuedAtMs: legacy.execution.lastEnqueuedAtMs }
      : {};
  const executionUpdatedAtMs = Math.max(
    existing.execution.updatedAtMs ?? existing.updatedAtMs,
    legacy.execution.updatedAtMs ?? legacy.updatedAtMs,
  );
  const status =
    existingIsIdle && legacyIsRunnable
      ? legacy.execution.lease
        ? legacy.execution.status
        : "pending"
      : pendingMessages2.length > 0 && existingIsIdle
        ? "pending"
        : existing.execution.status;
  return {
    ...existing,
    destination: existing.destination ?? legacy.destination,
    source: existing.source ?? legacy.source,
    createdAtMs: Math.min(existing.createdAtMs, legacy.createdAtMs),
    lastActivityAtMs: Math.max(
      existing.lastActivityAtMs,
      legacy.lastActivityAtMs,
    ),
    updatedAtMs: Math.max(existing.updatedAtMs, legacy.updatedAtMs),
    execution: {
      ...existing.execution,
      ...legacyLease,
      ...legacyRunId,
      ...legacyCheckpoint,
      ...legacyEnqueue,
      status,
      inboundMessageIds: uniqueStrings2([
        ...existing.execution.inboundMessageIds,
        ...legacy.execution.inboundMessageIds,
      ]),
      pendingCount: pendingMessages2.length,
      pendingMessages: pendingMessages2,
      updatedAtMs: executionUpdatedAtMs,
    },
  };
}
function compareIndexDescending2(left, right) {
  return (
    right.score - left.score ||
    right.conversationId.localeCompare(left.conversationId)
  );
}
function compareIndexAscending2(left, right) {
  return (
    left.score - right.score ||
    left.conversationId.localeCompare(right.conversationId)
  );
}
function normalizeIndexEntry2(value) {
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
function uniqueIndexEntries2(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  const entries = /* @__PURE__ */ new Map();
  for (const item of value) {
    const entry = normalizeIndexEntry2(item);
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
function normalizeAwaitingContinuationSummary(value) {
  if (!isRecord(value)) {
    return void 0;
  }
  const conversationId = toOptionalString(value.conversationId);
  const sessionId = toOptionalString(value.sessionId);
  const state = value.state;
  const resumeReason = value.resumeReason;
  const destination = parseDestination(value.destination);
  const updatedAtMs = toOptionalNumber(value.updatedAtMs);
  if (
    !conversationId ||
    !sessionId ||
    state !== "awaiting_resume" ||
    (resumeReason !== "timeout" && resumeReason !== "yield") ||
    !destination ||
    typeof updatedAtMs !== "number"
  ) {
    return void 0;
  }
  return {
    conversationId,
    destination,
    resumeReason,
    sessionId,
    state,
    updatedAtMs,
  };
}
function uniqueAwaitingContinuationSummaries(values) {
  const summaries = /* @__PURE__ */ new Map();
  for (const value of [...values].reverse()) {
    const summary = normalizeAwaitingContinuationSummary(value);
    if (!summary) {
      continue;
    }
    const key = `${summary.conversationId}:${summary.sessionId}`;
    if (!summaries.has(key)) {
      summaries.set(key, summary);
    }
  }
  return [...summaries.values()];
}
function redisIndexKey2(indexKey) {
  const prefix = getChatConfig().state.keyPrefix;
  return [...(prefix ? [prefix] : []), indexKey].join(":");
}
async function upsertEmulatedIndexEntry(args) {
  const existing = uniqueIndexEntries2(
    await args.stateAdapter.get(args.indexKey),
  );
  const next = [
    ...existing.filter((entry) => entry.conversationId !== args.conversationId),
    { conversationId: args.conversationId, score: args.score },
  ];
  const retained =
    args.indexKey === CONVERSATION_BY_ACTIVITY_INDEX_KEY2
      ? next
          .sort(compareIndexDescending2)
          .slice(0, CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH2)
      : next.sort(compareIndexAscending2);
  await args.stateAdapter.set(
    args.indexKey,
    retained,
    JUNIOR_THREAD_STATE_TTL_MS,
  );
}
async function removeEmulatedIndexEntry(args) {
  const existing = uniqueIndexEntries2(
    await args.stateAdapter.get(args.indexKey),
  );
  const next = existing.filter(
    (entry) => entry.conversationId !== args.conversationId,
  );
  if (next.length === existing.length) {
    return;
  }
  await args.stateAdapter.set(args.indexKey, next, JUNIOR_THREAD_STATE_TTL_MS);
}
async function upsertRedisIndexEntry(args) {
  const key = redisIndexKey2(args.indexKey);
  if (args.indexKey === CONVERSATION_BY_ACTIVITY_INDEX_KEY2) {
    const upsertBoundedActivityScript = `
      redis.call("ZADD", KEYS[1], ARGV[1], ARGV[2])
      redis.call("PEXPIRE", KEYS[1], ARGV[3])
      local extra = redis.call("ZCARD", KEYS[1]) - tonumber(ARGV[4])
      if extra > 0 then
        redis.call("ZREMRANGEBYRANK", KEYS[1], 0, extra - 1)
      end
      return 1
    `;
    await args.client.sendCommand([
      "EVAL",
      upsertBoundedActivityScript,
      "1",
      key,
      String(args.score),
      args.conversationId,
      String(JUNIOR_THREAD_STATE_TTL_MS),
      String(CONVERSATION_ACTIVITY_INDEX_MAX_LENGTH2),
    ]);
    return;
  }
  await args.client.sendCommand([
    "ZADD",
    key,
    String(args.score),
    args.conversationId,
  ]);
  await args.client.sendCommand([
    "PEXPIRE",
    key,
    String(JUNIOR_THREAD_STATE_TTL_MS),
  ]);
}
async function removeRedisIndexEntry(args) {
  await args.client.sendCommand([
    "ZREM",
    redisIndexKey2(args.indexKey),
    args.conversationId,
  ]);
}
async function upsertConversationIndexes(args) {
  const redisClient = args.redisStateAdapter?.getClient();
  const upsert = redisClient
    ? (indexKey, score) =>
        upsertRedisIndexEntry({
          client: redisClient,
          conversationId: args.conversation.conversationId,
          indexKey,
          score,
        })
    : (indexKey, score) =>
        upsertEmulatedIndexEntry({
          stateAdapter: args.stateAdapter,
          conversationId: args.conversation.conversationId,
          indexKey,
          score,
        });
  const remove = redisClient
    ? (indexKey) =>
        removeRedisIndexEntry({
          client: redisClient,
          conversationId: args.conversation.conversationId,
          indexKey,
        })
    : (indexKey) =>
        removeEmulatedIndexEntry({
          stateAdapter: args.stateAdapter,
          conversationId: args.conversation.conversationId,
          indexKey,
        });
  await upsert(
    CONVERSATION_BY_ACTIVITY_INDEX_KEY2,
    args.conversation.lastActivityAtMs,
  );
  if (args.conversation.execution.status === "idle") {
    await remove(CONVERSATION_ACTIVE_INDEX_KEY2);
    return;
  }
  await upsert(
    CONVERSATION_ACTIVE_INDEX_KEY2,
    args.conversation.execution.updatedAtMs ?? args.conversation.updatedAtMs,
  );
}
async function removeLegacyIndexEntry(args) {
  const existing = uniqueStringValues(
    await args.stateAdapter.get(LEGACY_CONVERSATION_WORK_INDEX_KEY),
  );
  const next = existing.filter((id) => id !== args.conversationId);
  if (next.length === existing.length) {
    return;
  }
  if (next.length === 0) {
    await args.stateAdapter.delete(LEGACY_CONVERSATION_WORK_INDEX_KEY);
    return;
  }
  await args.stateAdapter.set(
    LEGACY_CONVERSATION_WORK_INDEX_KEY,
    next,
    JUNIOR_THREAD_STATE_TTL_MS,
  );
}
async function migrateLegacyConversationWorkRedisState(context) {
  const legacyIds = uniqueStringValues(
    await context.stateAdapter.get(LEGACY_CONVERSATION_WORK_INDEX_KEY),
  );
  const result = {
    existing: 0,
    migrated: 0,
    missing: 0,
    scanned: legacyIds.length,
  };
  for (const conversationId of legacyIds) {
    const legacyKey = legacyConversationWorkKey(conversationId);
    const raw = await context.stateAdapter.get(legacyKey);
    if (raw == null) {
      result.missing += 1;
      await removeLegacyIndexEntry({
        conversationId,
        stateAdapter: context.stateAdapter,
      });
      continue;
    }
    const conversation = normalizeLegacyConversation(conversationId, raw);
    if (!conversation) {
      throw new Error(
        `Legacy conversation work state is invalid for ${conversationId}`,
      );
    }
    const existingConversation = await getConversation({
      conversationId,
      state: context.stateAdapter,
    });
    if (existingConversation) {
      const mergedConversation = mergeLegacyConversation(
        existingConversation,
        conversation,
      );
      await context.stateAdapter.set(
        conversationKey2(conversationId),
        mergedConversation,
        JUNIOR_THREAD_STATE_TTL_MS,
      );
      await upsertConversationIndexes({
        conversation: mergedConversation,
        redisStateAdapter: context.redisStateAdapter,
        stateAdapter: context.stateAdapter,
      });
      result.existing += 1;
      await context.stateAdapter.delete(legacyKey);
      await removeLegacyIndexEntry({
        conversationId,
        stateAdapter: context.stateAdapter,
      });
      continue;
    }
    await context.stateAdapter.set(
      conversationKey2(conversationId),
      conversation,
      JUNIOR_THREAD_STATE_TTL_MS,
    );
    await upsertConversationIndexes({
      conversation,
      redisStateAdapter: context.redisStateAdapter,
      stateAdapter: context.stateAdapter,
    });
    await context.stateAdapter.delete(legacyKey);
    await removeLegacyIndexEntry({
      conversationId,
      stateAdapter: context.stateAdapter,
    });
    result.migrated += 1;
  }
  return result;
}
async function isActiveContinuationSummary(context, summary) {
  const rawState =
    (await context.stateAdapter.get(threadStateKey(summary.conversationId))) ??
    {};
  const conversation = coerceThreadConversationState(rawState);
  return conversation.processing.activeTurnId === summary.sessionId;
}
async function seedAwaitingContinuationConversationWork(context, result) {
  const summaries = uniqueAwaitingContinuationSummaries(
    await context.stateAdapter.getList(AGENT_TURN_SESSION_INDEX_KEY),
  );
  result.scanned += summaries.length;
  for (const summary of summaries) {
    if (!(await isActiveContinuationSummary(context, summary))) {
      continue;
    }
    const existingConversation = await getConversation({
      conversationId: summary.conversationId,
      state: context.stateAdapter,
    });
    if (
      existingConversation?.destination &&
      !sameDestination(existingConversation.destination, summary.destination)
    ) {
      throw new Error(
        `Awaiting continuation destination does not match conversation ${summary.conversationId}`,
      );
    }
    if (
      existingConversation &&
      existingConversation.execution.status !== "idle"
    ) {
      continue;
    }
    await requestConversationWork({
      conversationId: summary.conversationId,
      destination: summary.destination,
      nowMs: Math.max(
        summary.updatedAtMs,
        existingConversation?.updatedAtMs ?? 0,
      ),
      state: context.stateAdapter,
    });
    if (existingConversation) {
      result.existing += 1;
    } else {
      result.migrated += 1;
    }
  }
}
async function migrateRedisConversationState(context) {
  const result = await migrateLegacyConversationWorkRedisState(context);
  await seedAwaitingContinuationConversationWork(context, result);
  return result;
}

// ../../../../../../private/tmp/0005_redis_conversation_state-entry.ts
var migration = {
  apiVersion: 1,
  async up(context) {
    return await migrateRedisConversationState({
      stateAdapter: context.state,
      redisStateAdapter: context.redis
        ? { getClient: () => ({ sendCommand: context.redis.sendCommand }) }
        : void 0,
      io: { info: context.log },
    });
  },
};
var redis_conversation_state_entry_default = migration;
export {
  redis_conversation_state_entry_default as default,
  migrateRedisConversationState,
};
