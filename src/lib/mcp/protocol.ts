/**
 * MCP protocol surface shared by the transport route and the tools.
 *
 * Transport: Streamable HTTP (2025-06-18 revision). The server answers JSON-RPC
 * 2.0 requests with a single JSON body (no SSE stream required for our
 * synchronous tools), and accepts notifications without a response body.
 */
export const MCP_PROTOCOL_VERSION = "2025-06-18";
export const MCP_SUPPORTED_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"] as const;
export const MCP_SERVER_NAME = "unheard-india-master-mcp";
export const MCP_SERVER_VERSION = "1.0.0";

export type JsonRpcId = string | number | null;

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export const RPC_ERRORS = {
  parseError: { code: -32700, message: "Parse error" },
  invalidRequest: { code: -32600, message: "Invalid Request" },
  methodNotFound: { code: -32601, message: "Method not found" },
  invalidParams: { code: -32602, message: "Invalid params" },
  internalError: { code: -32603, message: "Internal error" },
} as const;

/** Authentication failures use HTTP status codes with a WWW-Authenticate hint. */
export const AUTH_ERRORS = {
  missing: "missing_token",
  invalid: "invalid_token",
  expired: "expired_token",
  revoked: "revoked_token",
  insufficientScope: "insufficient_scope",
  clientDisabled: "client_disabled",
  ipBlocked: "ip_not_allowed",
  rateLimited: "rate_limited",
} as const;

export type AuthErrorCode = (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS];
