-- MCP write idempotency: replaying a client-scoped key returns the stored result.
CREATE TABLE IF NOT EXISTS "mcp_idempotency" (
  "client_id" uuid NOT NULL REFERENCES "mcp_clients"("id") ON DELETE CASCADE,
  "idempotency_key" text NOT NULL,
  "tool_name" text NOT NULL,
  "result" jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "mcp_idempotency_client_id_idempotency_key_pk" PRIMARY KEY ("client_id", "idempotency_key")
);
CREATE INDEX IF NOT EXISTS "mcp_idempotency_created_idx" ON "mcp_idempotency" ("created_at");
