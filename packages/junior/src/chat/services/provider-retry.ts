import type { PiMessage } from "@/chat/pi/messages";
import { isRetryableProviderMessage } from "@/chat/services/provider-error";
import {
  getPiMessageRole,
  trimTrailingAssistantMessages,
} from "@/chat/pi/transcript";

const PROVIDER_RETRY_DELAYS_MS = [2_000, 4_000, 8_000] as const;

/** Build the next provider retry step from Pi history, if the turn can resume. */
export function nextProviderRetry(args: {
  attempt: number;
  failure?: { stopReason?: string; errorMessage?: string };
  messages: PiMessage[];
}): { delayMs: number; messages: PiMessage[] } | undefined {
  const delayMs = PROVIDER_RETRY_DELAYS_MS[args.attempt];
  if (
    delayMs === undefined ||
    !args.failure ||
    !isRetryableProviderMessage(args.failure)
  ) {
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
