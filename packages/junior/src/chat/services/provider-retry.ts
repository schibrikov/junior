import type { PiMessage } from "@/chat/pi/messages";
import { ProviderError } from "@/chat/services/provider-error";

export { createProviderError } from "@/chat/services/provider-error";
import {
  getPiMessageRole,
  trimTrailingAssistantMessages,
} from "@/chat/pi/transcript";

const PROVIDER_RETRY_DELAYS_MS = [2_000, 4_000, 8_000] as const;
/** Return whether a provider-boundary error should be retried by the worker. */
export function isProviderRetryError(error: unknown): boolean {
  return error instanceof ProviderError && error.retryable;
}

/** Build the next provider retry step from Pi history, if the turn can resume. */
export function nextProviderRetry(args: {
  attempt: number;
  messages: PiMessage[];
  retryableFailure: boolean;
}): { delayMs: number; messages: PiMessage[] } | undefined {
  const delayMs = PROVIDER_RETRY_DELAYS_MS[args.attempt];
  if (delayMs === undefined || !args.retryableFailure) {
    return undefined;
  }

  const messages = trimTrailingAssistantMessages(args.messages);
  if (messages.length === args.messages.length) {
    return undefined;
  }

  const tailRole = getPiMessageRole(messages.at(-1));
  if (tailRole !== "user" && tailRole !== "toolResult") {
    return undefined;
  }

  return { delayMs, messages };
}
