const MAX_PROVIDER_RESPONSE_CHARS = 4_000;

export type ProviderErrorKind =
  | "auth"
  | "permission"
  | "rate_limit"
  | "capacity"
  | "timeout"
  | "network"
  | "server"
  | "invalid_request"
  | "quota"
  | "content_policy"
  | "unknown";

export interface ProviderErrorContext {
  modelId?: string;
  provider?: string;
}

export interface ProviderErrorDetails {
  kind: ProviderErrorKind;
  status?: number;
  provider?: string;
  modelId?: string;
  retryable: boolean;
  retryAfterMs?: number;
  fallbackEligible: boolean;
  providerResponse?: string;
}

/** Structured failure produced at an AI provider boundary. */
export class ProviderError extends Error {
  readonly code = "provider_error";
  readonly kind: ProviderErrorKind;
  readonly status?: number;
  readonly provider?: string;
  readonly modelId?: string;
  readonly retryable: boolean;
  readonly retryAfterMs?: number;
  readonly fallbackEligible: boolean;
  readonly providerResponse?: string;
  readonly userMessage: string;

  constructor(message: string, details: ProviderErrorDetails, cause?: unknown) {
    super(`AI provider error: ${message || "Unknown provider error"}`, {
      cause,
    });
    this.name = "ProviderError";
    this.kind = details.kind;
    this.status = details.status;
    this.provider = details.provider;
    this.modelId = details.modelId;
    this.retryable = details.retryable;
    this.retryAfterMs = details.retryAfterMs;
    this.fallbackEligible = details.fallbackEligible;
    this.providerResponse = details.providerResponse;
    this.userMessage = getProviderErrorUserMessage(this);
  }
}

type ErrorShape = Error & {
  status?: unknown;
  statusCode?: unknown;
  response?: { headers?: unknown };
};

function providerMessage(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).trim();
}

function extractStatus(error: unknown, message: string): number | undefined {
  if (error instanceof Error) {
    const shaped = error as ErrorShape;
    if (typeof shaped.status === "number") return shaped.status;
    if (typeof shaped.statusCode === "number") return shaped.statusCode;
  }
  const match = message.match(
    /^([45]\d\d)\b|\bstatus(?:Code)?["'=:\s]+([45]\d\d)\b/i,
  );
  const status = match?.[1] ?? match?.[2];
  return status ? Number(status) : undefined;
}

function extractField(message: string, field: string): string | undefined {
  const match = message.match(new RegExp(`"${field}"\\s*:\\s*"([^"]+)"`, "i"));
  return match?.[1];
}

function extractRetryAfterMs(error: unknown, message: string): number | undefined {
  const responseHeaders =
    error instanceof Error ? (error as ErrorShape).response?.headers : undefined;
  const retryAfter =
    responseHeaders instanceof Headers
      ? responseHeaders.get("retry-after")
      : responseHeaders && typeof responseHeaders === "object"
        ? (responseHeaders as Record<string, unknown>)["retry-after"]
        : undefined;
  const raw = typeof retryAfter === "string" || typeof retryAfter === "number"
    ? String(retryAfter)
    : message.match(/"retry-after"\s*:\s*"?([^",}]+)"?/i)?.[1];
  if (!raw) return undefined;
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1_000;
  const date = Date.parse(raw);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

function classifyProviderError(
  status: number | undefined,
  message: string,
): ProviderErrorKind {
  if (/content.?policy|safety|moderation/i.test(message)) return "content_policy";
  if (/insufficient.?quota|quota exceeded|usage limit|monthly usage limit|available balance|out of budget|billing/i.test(message)) return "quota";
  if (status === 401 || /invalid.?api.?key|no api key|authentication|missing credentials?|expired credentials?|revoked credentials?/i.test(message)) return "auth";
  if (status === 403 || /permission|forbidden|authorization/i.test(message)) return "permission";
  if (status === 429 || /rate.?limit|too many requests/i.test(message)) return "rate_limit";
  if (status === 503 || /overloaded|service.?unavailable|capacity/i.test(message)) return "capacity";
  if (/timed? out|timeout/i.test(message)) return "timeout";
  if (/network.?error|connection|fetch failed|socket|stream ended|ended before|ECONNRESET/i.test(message)) return "network";
  if (status !== undefined && status >= 500) return "server";
  if (status !== undefined && status >= 400) return "invalid_request";
  if (/context.?length|context.?window|validation|bad request|unsupported model|invalid model|unknown (?:ai gateway )?model|mismatched api/i.test(message)) return "invalid_request";
  return "unknown";
}

/** Normalize SDK, gateway, and Pi failures into one provider error contract. */
export function createProviderError(
  error: unknown,
  context: ProviderErrorContext = {},
): ProviderError {
  if (error instanceof ProviderError) return error;

  const message = providerMessage(error);
  const status = extractStatus(error, message);
  const kind = classifyProviderError(status, message);
  const retryable = [
    "rate_limit",
    "capacity",
    "timeout",
    "network",
    "server",
    "unknown",
  ].includes(kind);
  const fallbackEligible = ["capacity", "timeout", "network", "server"].includes(kind);
  const provider = context.provider ?? extractField(message, "resolvedProvider");
  const modelId = context.modelId ?? extractField(message, "originalModelId");

  return new ProviderError(
    message,
    {
      kind,
      status,
      provider,
      modelId,
      retryable: Boolean(message) && retryable,
      retryAfterMs: extractRetryAfterMs(error, message),
      fallbackEligible,
      providerResponse: message
        ? message.slice(0, MAX_PROVIDER_RESPONSE_CHARS)
        : undefined,
    },
    error,
  );
}

/** Return stable, sanitized copy suitable for a terminal user response. */
export function getProviderErrorUserMessage(error: ProviderError): string {
  switch (error.kind) {
    case "capacity":
      return "The selected model is temporarily unavailable. I retried it, but it is still at capacity. Please try again shortly.";
    case "rate_limit": {
      const retrySeconds = error.retryAfterMs
        ? Math.max(1, Math.ceil(error.retryAfterMs / 1_000))
        : undefined;
      return retrySeconds
        ? `The model is rate-limited. Please try again in about ${retrySeconds} seconds.`
        : "The model is rate-limited. Please try again shortly.";
    }
    case "timeout":
    case "network":
    case "server":
      return "The model provider had a temporary connection problem. Please try again.";
    case "auth":
    case "permission":
      return "The model provider rejected Junior's credentials. This needs an administrator or configuration fix.";
    case "quota":
      return "The model provider's usage quota has been exhausted. This needs an administrator or billing configuration fix.";
    default:
      return "";
  }
}

/** Return safe structured fields for terminal failure telemetry. */
export function getProviderErrorAttributes(
  error: ProviderError,
): Record<string, unknown> {
  return {
    "app.ai.provider_error.kind": error.kind,
    "app.ai.provider_error.retryable": error.retryable,
    "app.ai.provider_error.fallback_eligible": error.fallbackEligible,
    ...(error.status !== undefined
      ? { "app.ai.provider_error.status": error.status }
      : {}),
    ...(error.retryAfterMs !== undefined
      ? { "app.ai.provider_error.retry_after_ms": error.retryAfterMs }
      : {}),
    ...(error.provider
      ? { "gen_ai.provider.name": error.provider }
      : {}),
    ...(error.modelId
      ? { "gen_ai.request.model": error.modelId }
      : {}),
  };
}
