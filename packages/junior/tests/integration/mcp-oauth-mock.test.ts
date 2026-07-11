import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  EVAL_MCP_AUTHORIZATION_ENDPOINT,
  EVAL_MCP_REGISTRATION_ENDPOINT,
  EVAL_MCP_SERVER_URL,
  EVAL_MCP_TOKEN_ENDPOINT,
  readEvalMcpAuthRequests,
  readEvalMcpTokenExchanges,
} from "../msw/handlers/eval-mcp-auth";

const CALLBACK_URL =
  "https://junior.example.com/api/oauth/callback/mcp/eval-auth";

function tokenRequest(params: Record<string, string>): Promise<Response> {
  return fetch(EVAL_MCP_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
}

async function registerClient(): Promise<string> {
  const response = await fetch(EVAL_MCP_REGISTRATION_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "Junior MCP Client",
      redirect_uris: [CALLBACK_URL],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
  });
  expect(response.status).toBe(200);
  const body = (await response.json()) as { client_id: string };
  return body.client_id;
}

async function authorizeClient(args: {
  clientId: string;
  state: string;
  verifier: string;
}): Promise<string> {
  const authorizationUrl = new URL(EVAL_MCP_AUTHORIZATION_ENDPOINT);
  authorizationUrl.search = new URLSearchParams({
    client_id: args.clientId,
    code_challenge: createHash("sha256")
      .update(args.verifier)
      .digest("base64url"),
    code_challenge_method: "S256",
    redirect_uri: CALLBACK_URL,
    response_type: "code",
    scope: "mcp:read",
    state: args.state,
  }).toString();
  const authorization = await fetch(authorizationUrl, {
    redirect: "manual",
  });
  expect(authorization.status).toBe(302);
  const callback = new URL(authorization.headers.get("location")!);
  return callback.searchParams.get("code")!;
}

describe("MCP OAuth test authorization server", () => {
  it("rejects malformed dynamic client metadata", async () => {
    const response = await fetch(EVAL_MCP_REGISTRATION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify("registration-secret"),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "invalid_client_metadata",
    });
    expect(JSON.stringify(readEvalMcpAuthRequests())).not.toContain(
      "registration-secret",
    );
  });

  it("rejects an unregistered callback and redacts captured client secrets", async () => {
    const response = await fetch(EVAL_MCP_REGISTRATION_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: "Bearer registration-secret",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_name: "Untrusted test client",
        client_secret: "client-secret",
        redirect_uris: ["https://attacker.example/callback"],
      }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "invalid_client_metadata",
    });
    expect(readEvalMcpAuthRequests()).toEqual([
      expect.objectContaining({
        phase: "registration",
        headers: expect.objectContaining({
          authorization: "[redacted]",
        }),
        params: expect.objectContaining({
          client_secret: "[redacted]",
          redirect_uris: ["https://attacker.example/callback"],
        }),
      }),
    ]);
  });

  it("issues PKCE-bound tokens and rejects stale rotating refresh tokens", async () => {
    const preIssuanceRefresh = await tokenRequest({
      grant_type: "refresh_token",
      refresh_token: "eval-auth-refresh-token",
    });
    expect(preIssuanceRefresh.status).toBe(400);

    const clientId = await registerClient();
    const verifier = "pkce-verifier-that-is-long-enough-for-the-oauth-test";
    const code = await authorizeClient({
      clientId,
      state: "state-secret",
      verifier,
    });

    const wrongVerifier = await tokenRequest({
      client_id: clientId,
      code,
      code_verifier: "wrong-verifier",
      grant_type: "authorization_code",
      redirect_uri: CALLBACK_URL,
    });
    expect(wrongVerifier.status).toBe(400);
    await expect(wrongVerifier.json()).resolves.toMatchObject({
      error: "invalid_grant",
    });

    const initial = await tokenRequest({
      client_id: clientId,
      code,
      code_verifier: verifier,
      grant_type: "authorization_code",
      redirect_uri: CALLBACK_URL,
    });
    expect(initial.status).toBe(200);
    const initialTokens = (await initial.json()) as {
      access_token: string;
      refresh_token: string;
    };

    const widenedRefresh = await tokenRequest({
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: initialTokens.refresh_token,
      scope: "mcp:read mcp:write",
    });
    expect(widenedRefresh.status).toBe(400);
    await expect(widenedRefresh.json()).resolves.toMatchObject({
      error: "invalid_scope",
    });

    const firstRefresh = await tokenRequest({
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: initialTokens.refresh_token,
    });
    expect(firstRefresh.status).toBe(200);
    const firstRefreshTokens = (await firstRefresh.json()) as {
      access_token: string;
      refresh_token: string;
    };
    expect(firstRefreshTokens.refresh_token).not.toBe(
      initialTokens.refresh_token,
    );

    const staleRefresh = await tokenRequest({
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: initialTokens.refresh_token,
    });
    expect(staleRefresh.status).toBe(400);

    const secondRefresh = await tokenRequest({
      client_id: clientId,
      grant_type: "refresh_token",
      refresh_token: firstRefreshTokens.refresh_token,
    });
    expect(secondRefresh.status).toBe(200);
    const secondRefreshTokens = (await secondRefresh.json()) as {
      access_token: string;
      refresh_token: string;
    };

    const resourceResponse = await fetch(EVAL_MCP_SERVER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secondRefreshTokens.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {},
      }),
    });
    expect(resourceResponse.status).toBe(200);
    expect(readEvalMcpTokenExchanges()).toEqual([
      expect.objectContaining({
        grantType: "authorization_code",
        pkceVerified: true,
        refreshGeneration: 0,
      }),
      expect.objectContaining({
        grantType: "refresh_token",
        refreshGeneration: 1,
      }),
      expect.objectContaining({
        grantType: "refresh_token",
        refreshGeneration: 2,
      }),
    ]);

    const capture = JSON.stringify(readEvalMcpAuthRequests());
    expect(capture).not.toContain(verifier);
    expect(capture).not.toContain("state-secret");
    expect(capture).not.toContain(initialTokens.refresh_token);
    expect(capture).not.toContain(firstRefreshTokens.refresh_token);
    expect(capture).toContain("[redacted]");
  });

  it("keeps interleaved registrations, grants, and refresh families isolated", async () => {
    const [clientA, clientB] = await Promise.all([
      registerClient(),
      registerClient(),
    ]);
    expect(clientA).not.toBe(clientB);

    const verifierA = "pkce-verifier-for-concurrent-client-a-123456789";
    const verifierB = "pkce-verifier-for-concurrent-client-b-123456789";
    const [codeA, codeB] = await Promise.all([
      authorizeClient({
        clientId: clientA,
        state: "state-a",
        verifier: verifierA,
      }),
      authorizeClient({
        clientId: clientB,
        state: "state-b",
        verifier: verifierB,
      }),
    ]);
    expect(codeA).not.toBe(codeB);

    const [exchangeA, exchangeB] = await Promise.all([
      tokenRequest({
        client_id: clientA,
        code: codeA,
        code_verifier: verifierA,
        grant_type: "authorization_code",
        redirect_uri: CALLBACK_URL,
      }),
      tokenRequest({
        client_id: clientB,
        code: codeB,
        code_verifier: verifierB,
        grant_type: "authorization_code",
        redirect_uri: CALLBACK_URL,
      }),
    ]);
    expect([exchangeA.status, exchangeB.status]).toEqual([200, 200]);
    const tokensA = (await exchangeA.json()) as {
      access_token: string;
      refresh_token: string;
    };
    const tokensB = (await exchangeB.json()) as {
      access_token: string;
      refresh_token: string;
    };
    expect(tokensA).not.toEqual(tokensB);

    const [refreshA, refreshB] = await Promise.all([
      tokenRequest({
        client_id: clientA,
        grant_type: "refresh_token",
        refresh_token: tokensA.refresh_token,
      }),
      tokenRequest({
        client_id: clientB,
        grant_type: "refresh_token",
        refresh_token: tokensB.refresh_token,
      }),
    ]);
    expect([refreshA.status, refreshB.status]).toEqual([200, 200]);
    expect(readEvalMcpTokenExchanges()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          clientId: clientA,
          grantType: "authorization_code",
        }),
        expect.objectContaining({
          clientId: clientB,
          grantType: "authorization_code",
        }),
        expect.objectContaining({
          clientId: clientA,
          grantType: "refresh_token",
          refreshGeneration: 1,
        }),
        expect.objectContaining({
          clientId: clientB,
          grantType: "refresh_token",
          refreshGeneration: 1,
        }),
      ]),
    );
  });
});
