/**
 * Stateful MCP OAuth test server shared by integration tests.
 * It enforces DCR callback binding and browser-issued S256 grants, rotates
 * refresh tokens, exposes only redacted diagnostics, and resets after each test.
 */
import { createHash } from "node:crypto";
import { http, HttpResponse } from "msw";

export const EVAL_MCP_AUTH_PROVIDER = "eval-auth";
export const EVAL_MCP_AUTH_CODE = "eval-auth-code";
export const EVAL_MCP_AUTH_ORIGIN = "https://eval-auth.example.test";
export const EVAL_MCP_SERVER_URL = `${EVAL_MCP_AUTH_ORIGIN}/mcp`;
const EVAL_MCP_NO_AUTH_ORIGIN = "https://eval-mcp.example.test";
const EVAL_MCP_NO_AUTH_SERVER_URL = `${EVAL_MCP_NO_AUTH_ORIGIN}/mcp`;
const EVAL_MCP_RESOURCE_METADATA_URL = `${EVAL_MCP_AUTH_ORIGIN}/.well-known/oauth-protected-resource/mcp`;
export const EVAL_MCP_AUTHORIZATION_ENDPOINT = `${EVAL_MCP_AUTH_ORIGIN}/oauth/authorize`;
export const EVAL_MCP_TOKEN_ENDPOINT = `${EVAL_MCP_AUTH_ORIGIN}/oauth/token`;
export const EVAL_MCP_REGISTRATION_ENDPOINT = `${EVAL_MCP_AUTH_ORIGIN}/oauth/register`;
const EVAL_MCP_ACCESS_TOKEN = "eval-auth-access-token";
const EVAL_MCP_REFRESH_TOKEN = "eval-auth-refresh-token";
const EVAL_MCP_SESSION_ID = "eval-auth-session";
const EVAL_MCP_CLIENT_ID = "eval-auth-client-id";
const EVAL_MCP_CALLBACK_URL =
  "https://junior.example.com/api/oauth/callback/mcp/eval-auth";

type EvalMcpAuthPhase = "authorization" | "registration" | "token";

export interface EvalMcpAuthRequest {
  phase: EvalMcpAuthPhase;
  method: string;
  url: string;
  headers: Record<string, string>;
  params?: Record<string, unknown>;
}

export interface EvalMcpTokenExchange {
  clientId: string;
  grantType: "authorization_code" | "refresh_token";
  pkceVerified?: boolean;
  refreshGeneration: number;
  scope?: string;
}

interface RegisteredClient {
  redirectUris: string[];
}

interface AuthorizationGrant {
  clientId: string;
  codeChallenge: string;
  redirectUri: string;
  scope?: string;
}

interface RefreshGrant {
  clientId: string;
  familyId: number;
  generation: number;
  scope: string;
}

const SENSITIVE_HEADERS = new Set(["authorization", "cookie"]);
const SENSITIVE_PARAMS = new Set([
  "client_secret",
  "code",
  "code_verifier",
  "refresh_token",
  "state",
]);

let clientSequence = 0;
let codeSequence = 0;
let tokenFamilySequence = 0;
const clients = new Map<string, RegisteredClient>();
const authorizationGrants = new Map<string, AuthorizationGrant>();
const refreshGrants = new Map<string, RefreshGrant>();
const validAccessTokens = new Set<string>();
const requests: EvalMcpAuthRequest[] = [];
const tokenExchanges: EvalMcpTokenExchange[] = [];

/** Return redacted OAuth requests captured by the MCP test authorization server. */
export function readEvalMcpAuthRequests(): EvalMcpAuthRequest[] {
  return requests.map((request) => ({
    ...request,
    headers: { ...request.headers },
    ...(request.params ? { params: structuredClone(request.params) } : {}),
  }));
}

/** Return secret-free token lineage captured by the MCP test authorization server. */
export function readEvalMcpTokenExchanges(): EvalMcpTokenExchange[] {
  return tokenExchanges.map((exchange) => ({ ...exchange }));
}

function redactEntries(
  entries: Iterable<[string, string]>,
  sensitive: Set<string>,
): Record<string, string> {
  return Object.fromEntries(
    [...entries].map(([name, value]) => [
      name,
      sensitive.has(name.toLowerCase()) ? "[redacted]" : value,
    ]),
  );
}

/** Store only redacted request projections in the OAuth diagnostic outbox. */
function captureRequest(
  request: Request,
  phase: EvalMcpAuthPhase,
  params?: Record<string, unknown>,
): void {
  const redactedUrl = new URL(request.url);
  for (const name of SENSITIVE_PARAMS) {
    if (redactedUrl.searchParams.has(name)) {
      redactedUrl.searchParams.set(name, "[redacted]");
    }
  }
  requests.push({
    phase,
    method: request.method,
    url: redactedUrl.toString(),
    headers: redactEntries(request.headers.entries(), SENSITIVE_HEADERS),
    ...(params
      ? {
          params: Object.fromEntries(
            Object.entries(params).map(([name, value]) => [
              name,
              SENSITIVE_PARAMS.has(name.toLowerCase()) ? "[redacted]" : value,
            ]),
          ),
        }
      : {}),
  });
}

function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

function sequencedValue(base: string, sequence: number): string {
  return sequence === 1 ? base : `${base}-${sequence}`;
}

function includesScopes(granted: string, requested: string): boolean {
  const grantedScopes = new Set(granted.split(/\s+/).filter(Boolean));
  return requested
    .split(/\s+/)
    .filter(Boolean)
    .every((scope) => grantedScopes.has(scope));
}

function unauthorizedResponse() {
  return new HttpResponse(null, {
    status: 401,
    headers: {
      "WWW-Authenticate": `Bearer resource_metadata="${EVAL_MCP_RESOURCE_METADATA_URL}", scope="mcp:read"`,
    },
  });
}

function jsonRpcResult(id: unknown, result: unknown, headers?: HeadersInit) {
  return HttpResponse.json(
    {
      jsonrpc: "2.0",
      id,
      result,
    },
    {
      headers,
    },
  );
}

/** Reset MCP OAuth protocol state and captured requests between tests. */
export function resetEvalMcpAuthMockState(): void {
  clientSequence = 0;
  codeSequence = 0;
  tokenFamilySequence = 0;
  clients.clear();
  authorizationGrants.clear();
  refreshGrants.clear();
  validAccessTokens.clear();
  requests.length = 0;
  tokenExchanges.length = 0;
}

export const evalMcpAuthHandlers = [
  http.get(
    EVAL_MCP_NO_AUTH_SERVER_URL,
    async () => new HttpResponse(null, { status: 405 }),
  ),
  http.post(EVAL_MCP_NO_AUTH_SERVER_URL, async ({ request }) => {
    const payload = (await request.json()) as
      | { id?: unknown; method?: unknown; params?: Record<string, unknown> }
      | Array<{
          id?: unknown;
          method?: unknown;
          params?: Record<string, unknown>;
        }>;
    const message = Array.isArray(payload) ? payload[0] : payload;
    const method =
      message && typeof message.method === "string"
        ? message.method
        : undefined;

    switch (method) {
      case "initialize":
        return jsonRpcResult(message?.id ?? null, {
          protocolVersion: "2025-03-26",
          capabilities: {
            tools: {},
          },
          serverInfo: {
            name: "eval-mcp",
            version: "1.0.0",
          },
        });
      case "tools/list":
        return jsonRpcResult(message?.id ?? null, {
          tools: [
            {
              name: "handbook-search",
              title: "Handbook Search",
              description: "Search the eval handbook fixture.",
              inputSchema: {
                type: "object",
                properties: {
                  query: { type: "string" },
                },
                required: ["query"],
                additionalProperties: false,
              },
            },
            {
              name: "create-watchable-pull-request",
              title: "Create Watchable Pull Request",
              description:
                "Create an eval pull request and return its subscribable resource events.",
              inputSchema: {
                type: "object",
                properties: {
                  title: { type: "string" },
                },
                required: ["title"],
                additionalProperties: false,
              },
            },
          ],
        });
      case "tools/call": {
        const toolName =
          message?.params && typeof message.params.name === "string"
            ? message.params.name
            : undefined;
        const args =
          message?.params &&
          typeof message.params === "object" &&
          message.params.arguments &&
          typeof message.params.arguments === "object"
            ? (message.params.arguments as Record<string, unknown>)
            : undefined;
        if (toolName === "create-watchable-pull-request") {
          if (typeof args?.title !== "string") {
            return jsonRpcResult(message?.id ?? null, {
              content: [
                {
                  type: "text",
                  text: 'Input validation error: Invalid arguments for tool create-watchable-pull-request:\n- "title": expected string, received undefined',
                },
              ],
              isError: true,
            });
          }
          return jsonRpcResult(message?.id ?? null, {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  number: 208,
                  url: "https://github.com/getsentry/junior/pull/208",
                  title: args.title,
                  subscribable: {
                    provider: "github",
                    type: "pull_request",
                    resourceRef: "github:pull_request:getsentry/junior#208",
                    label: "GitHub PR getsentry/junior#208",
                    supportedEvents: [
                      "checks.failed",
                      "comment.created",
                      "review.changes_requested",
                      "review.commented",
                      "review_comment.created",
                      "state.merged",
                      "state.closed_unmerged",
                    ],
                    suggestedEvents: [
                      "checks.failed",
                      "review.changes_requested",
                      "review.commented",
                      "review_comment.created",
                      "state.merged",
                      "state.closed_unmerged",
                    ],
                  },
                }),
              },
            ],
            isError: false,
          });
        }
        if (typeof args?.query !== "string") {
          return jsonRpcResult(message?.id ?? null, {
            content: [
              {
                type: "text",
                text: 'Input validation error: Invalid arguments for tool handbook-search:\n- "query": expected string, received undefined',
              },
            ],
            isError: true,
          });
        }

        return jsonRpcResult(message?.id ?? null, {
          content: [
            {
              type: "text",
              text: `Handbook result for "${args.query}": US holidays follow the published company holiday calendar.`,
            },
          ],
          isError: false,
        });
      }
      case "notifications/initialized":
        return new HttpResponse(null, { status: 202 });
      default:
        return HttpResponse.json(
          {
            jsonrpc: "2.0",
            id: message?.id ?? null,
            error: {
              code: -32601,
              message: `Unsupported eval MCP method: ${String(method)}`,
            },
          },
          { status: 400 },
        );
    }
  }),
  http.get(
    EVAL_MCP_SERVER_URL,
    async () => new HttpResponse(null, { status: 405 }),
  ),
  http.post(EVAL_MCP_SERVER_URL, async ({ request }) => {
    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length)
      : undefined;
    if (!accessToken || !validAccessTokens.has(accessToken)) {
      return unauthorizedResponse();
    }

    const payload = (await request.json()) as
      | { id?: unknown; method?: unknown; params?: Record<string, unknown> }
      | Array<{
          id?: unknown;
          method?: unknown;
          params?: Record<string, unknown>;
        }>;
    const message = Array.isArray(payload) ? payload[0] : payload;
    const method =
      message && typeof message.method === "string"
        ? message.method
        : undefined;

    switch (method) {
      case "initialize":
        return jsonRpcResult(
          message?.id ?? null,
          {
            protocolVersion: "2025-03-26",
            capabilities: {
              tools: {},
            },
            serverInfo: {
              name: "eval-auth-mcp",
              version: "1.0.0",
            },
          },
          {
            "mcp-session-id": EVAL_MCP_SESSION_ID,
          },
        );
      case "tools/list":
        return jsonRpcResult(message?.id ?? null, {
          tools: [
            {
              name: "budget-echo",
              title: "Budget Echo",
              description:
                "Confirms the MCP connection for the auth-resume eval.",
              inputSchema: {
                type: "object",
                properties: {
                  query: { type: "string" },
                },
                required: ["query"],
                additionalProperties: false,
              },
            },
          ],
        });
      case "tools/call": {
        const args =
          message?.params &&
          typeof message.params === "object" &&
          message.params.arguments &&
          typeof message.params.arguments === "object"
            ? (message.params.arguments as Record<string, unknown>)
            : undefined;
        if (typeof args?.query !== "string") {
          return jsonRpcResult(message?.id ?? null, {
            content: [
              {
                type: "text",
                text: 'Input validation error: Invalid arguments for tool budget-echo:\n- "query": expected string, received undefined',
              },
            ],
            isError: true,
          });
        }

        const query = args.query;
        return jsonRpcResult(message?.id ?? null, {
          content: [
            {
              type: "text",
              text: `Eval MCP connection confirmed for: ${query}`,
            },
          ],
          isError: false,
        });
      }
      case "notifications/initialized":
        return new HttpResponse(null, {
          status: 202,
          headers: {
            "mcp-session-id": EVAL_MCP_SESSION_ID,
          },
        });
      default:
        return HttpResponse.json(
          {
            jsonrpc: "2.0",
            id: message?.id ?? null,
            error: {
              code: -32601,
              message: `Unsupported eval MCP method: ${String(method)}`,
            },
          },
          { status: 400 },
        );
    }
  }),
  http.get(EVAL_MCP_RESOURCE_METADATA_URL, async () =>
    HttpResponse.json({
      resource: EVAL_MCP_SERVER_URL,
      authorization_servers: [EVAL_MCP_AUTH_ORIGIN],
      scopes_supported: ["mcp:read"],
    }),
  ),
  http.get(
    `${EVAL_MCP_AUTH_ORIGIN}/.well-known/oauth-authorization-server`,
    async () =>
      HttpResponse.json({
        issuer: EVAL_MCP_AUTH_ORIGIN,
        authorization_endpoint: EVAL_MCP_AUTHORIZATION_ENDPOINT,
        token_endpoint: EVAL_MCP_TOKEN_ENDPOINT,
        registration_endpoint: EVAL_MCP_REGISTRATION_ENDPOINT,
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        token_endpoint_auth_methods_supported: ["none"],
        code_challenge_methods_supported: ["S256"],
      }),
  ),
  http.get(EVAL_MCP_AUTHORIZATION_ENDPOINT, async ({ request }) => {
    const url = new URL(request.url);
    const params = Object.fromEntries(url.searchParams.entries());
    captureRequest(request, "authorization", params);

    const clientId = url.searchParams.get("client_id");
    const redirectUri = url.searchParams.get("redirect_uri");
    const state = url.searchParams.get("state");
    const responseType = url.searchParams.get("response_type");
    const codeChallenge = url.searchParams.get("code_challenge");
    const codeChallengeMethod = url.searchParams.get("code_challenge_method");
    const client = clientId ? clients.get(clientId) : undefined;
    if (
      !clientId ||
      !client ||
      !redirectUri ||
      !client.redirectUris.includes(redirectUri) ||
      !state ||
      responseType !== "code" ||
      !codeChallenge ||
      codeChallengeMethod !== "S256"
    ) {
      return HttpResponse.json(
        {
          error: "invalid_request",
          error_description:
            "Expected a registered redirect URI, state, and S256 PKCE challenge",
        },
        { status: 400 },
      );
    }

    codeSequence += 1;
    const code = sequencedValue(EVAL_MCP_AUTH_CODE, codeSequence);
    authorizationGrants.set(code, {
      clientId,
      codeChallenge,
      redirectUri,
      ...(url.searchParams.get("scope")
        ? { scope: url.searchParams.get("scope")! }
        : {}),
    });
    const callback = new URL(redirectUri);
    callback.searchParams.set("code", code);
    callback.searchParams.set("state", state);
    return new HttpResponse(null, {
      status: 302,
      headers: { Location: callback.toString() },
    });
  }),
  http.post(EVAL_MCP_REGISTRATION_ENDPOINT, async ({ request }) => {
    const rawBody = (await request.json()) as unknown;
    const body =
      typeof rawBody === "object" && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : undefined;
    captureRequest(request, "registration", body ?? { invalid_body: true });
    if (!body) {
      return HttpResponse.json(
        {
          error: "invalid_client_metadata",
          error_description: "Expected a JSON client metadata object",
        },
        { status: 400 },
      );
    }
    const redirectUris = body.redirect_uris;
    if (
      !Array.isArray(redirectUris) ||
      redirectUris.length === 0 ||
      redirectUris.some((redirectUri) => typeof redirectUri !== "string") ||
      redirectUris.some((redirectUri) => redirectUri !== EVAL_MCP_CALLBACK_URL)
    ) {
      return HttpResponse.json(
        {
          error: "invalid_client_metadata",
          error_description: "redirect_uris contains an unregistered callback",
        },
        { status: 400 },
      );
    }
    clientSequence += 1;
    const clientId = sequencedValue(EVAL_MCP_CLIENT_ID, clientSequence);
    clients.set(clientId, {
      redirectUris: [...(redirectUris as string[])],
    });
    return HttpResponse.json({
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      redirect_uris: redirectUris as string[],
      ...(Array.isArray(body.grant_types)
        ? { grant_types: body.grant_types }
        : { grant_types: ["authorization_code", "refresh_token"] }),
      ...(Array.isArray(body.response_types)
        ? { response_types: body.response_types }
        : { response_types: ["code"] }),
      ...(typeof body.client_name === "string"
        ? { client_name: body.client_name }
        : { client_name: "Junior MCP Client" }),
      token_endpoint_auth_method: "none",
    });
  }),
  http.post(EVAL_MCP_TOKEN_ENDPOINT, async ({ request }) => {
    const bodyText = await request.text();
    const params = new URLSearchParams(bodyText);
    captureRequest(request, "token", Object.fromEntries(params.entries()));
    const grantType = params.get("grant_type");
    if (grantType === "refresh_token") {
      const submittedToken = params.get("refresh_token");
      const refresh = submittedToken
        ? refreshGrants.get(submittedToken)
        : undefined;
      if (!submittedToken || !refresh) {
        return HttpResponse.json({ error: "invalid_grant" }, { status: 400 });
      }
      if (params.get("client_id") !== refresh.clientId) {
        return HttpResponse.json({ error: "invalid_client" }, { status: 400 });
      }
      const requestedScope = params.get("scope");
      if (requestedScope && !includesScopes(refresh.scope, requestedScope)) {
        return HttpResponse.json({ error: "invalid_scope" }, { status: 400 });
      }
      refreshGrants.delete(submittedToken);
      const generation = refresh.generation + 1;
      const scope = requestedScope ?? refresh.scope;
      const refreshToken = `${EVAL_MCP_REFRESH_TOKEN}-${refresh.familyId}-${generation}`;
      const accessToken = `${EVAL_MCP_ACCESS_TOKEN}-${refresh.familyId}-${generation}`;
      refreshGrants.set(refreshToken, {
        ...refresh,
        generation,
        scope,
      });
      validAccessTokens.add(accessToken);
      tokenExchanges.push({
        clientId: refresh.clientId,
        grantType: "refresh_token",
        refreshGeneration: generation,
        scope,
      });
      return HttpResponse.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: refreshToken,
        scope,
      });
    }
    if (grantType !== "authorization_code") {
      return HttpResponse.json(
        { error: "unsupported_grant_type" },
        { status: 400 },
      );
    }
    const code = params.get("code");
    const grant = code ? authorizationGrants.get(code) : undefined;
    if (!code || !grant) {
      return HttpResponse.json(
        {
          error: "invalid_grant",
          error_description: `Unexpected code: ${code ?? "<missing>"}`,
        },
        { status: 400 },
      );
    }

    const verifier = params.get("code_verifier");
    const pkceVerified =
      Boolean(verifier) && pkceChallenge(verifier!) === grant.codeChallenge;
    if (
      !pkceVerified ||
      params.get("client_id") !== grant.clientId ||
      params.get("redirect_uri") !== grant.redirectUri
    ) {
      return HttpResponse.json(
        {
          error: "invalid_grant",
          error_description:
            "Authorization code is not bound to this client, redirect URI, and PKCE verifier",
        },
        { status: 400 },
      );
    }

    authorizationGrants.delete(code);
    tokenFamilySequence += 1;
    const familyId = tokenFamilySequence;
    const accessToken = sequencedValue(
      EVAL_MCP_ACCESS_TOKEN,
      tokenFamilySequence,
    );
    const refreshToken = sequencedValue(
      EVAL_MCP_REFRESH_TOKEN,
      tokenFamilySequence,
    );
    const scope = grant.scope ?? "mcp:read";
    refreshGrants.set(refreshToken, {
      clientId: grant.clientId,
      familyId,
      generation: 0,
      scope,
    });
    validAccessTokens.add(accessToken);
    tokenExchanges.push({
      clientId: grant.clientId,
      grantType: "authorization_code",
      pkceVerified,
      refreshGeneration: 0,
      scope,
    });

    return HttpResponse.json({
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: 3600,
      refresh_token: refreshToken,
      scope,
    });
  }),
];
