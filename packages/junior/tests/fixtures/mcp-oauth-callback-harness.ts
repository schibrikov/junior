import type { AgentRunner } from "@/chat/runtime/agent-runner";
import {
  waitUntilCallbacks,
  testWaitUntil,
} from "./oauth-callback-after-harness";
import { realAgentRunner } from "./agent-runner";

/** Visit a stored MCP authorization URL and return its issued callback parameters. */
export async function authorizeMcpOauthSession(
  authSessionId: string,
): Promise<{ code: string; state: string }> {
  const { getMcpAuthSession } = await import("@/chat/mcp/auth-store");
  const session = await getMcpAuthSession(authSessionId);
  if (!session?.authorizationUrl) {
    throw new Error(
      `Missing authorization URL for MCP session ${authSessionId}`,
    );
  }
  const authorization = await fetch(session.authorizationUrl, {
    redirect: "manual",
  });
  const location = authorization.headers.get("location");
  if (authorization.status !== 302 || !location) {
    throw new Error(
      `MCP authorization endpoint returned ${authorization.status} without a callback`,
    );
  }
  const callback = new URL(location);
  const code = callback.searchParams.get("code");
  const state = callback.searchParams.get("state");
  if (!code || !state) {
    throw new Error("MCP authorization callback omitted code or state");
  }
  return { code, state };
}

export async function runMcpOauthCallbackRoute(args: {
  provider: string;
  state: string;
  code: string;
  agentRunner?: AgentRunner;
}) {
  waitUntilCallbacks.length = 0;
  const { GET } = await import("@/handlers/mcp-oauth-callback");
  const response = await GET(
    new Request(
      `https://junior.example.com/api/oauth/callback/mcp/${args.provider}?state=${encodeURIComponent(args.state)}&code=${encodeURIComponent(args.code)}`,
      { method: "GET" },
    ),
    args.provider,
    testWaitUntil,
    { agentRunner: args.agentRunner ?? realAgentRunner },
  );
  const callbacks = waitUntilCallbacks.splice(0, waitUntilCallbacks.length);
  for (const callback of callbacks) {
    await callback();
  }
  if (response.status === 200 && callbacks.length === 0) {
    throw new Error(
      `MCP OAuth callback route returned 200 without registering waitUntil() work for provider "${args.provider}"`,
    );
  }
  return response;
}
