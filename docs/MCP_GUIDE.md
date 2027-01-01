# Master MCP Guide

- **Endpoint:** `/mcp` (Streamable HTTP transport via `@modelcontextprotocol/sdk`).
- **OAuth 2.1 Discovery:** `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`.
- **Token Exchange:** `/oauth/token` (Authorization Code + PKCE S256 required).
- **Revocation:** `/oauth/revoke`.
- **API-Key Alternative:** Supply `x-mcp-api-key: ui_mcp_...` or `Authorization: Bearer ui_mcp_...`. Keys are SHA-256 hashed, shown once at creation, scoped, expiring, and immediately revocable.

## Governance & Risk Tiers
- **Tier 0:** Public read-only (`search_archive`, `get_case`, `list_cases`, `get_case_timeline`, `list_categories`, `get_public_statistics`, `get_methodology`, `search_documents`).
- **Tier 2:** Draft creation/editing (`create_case_draft`, `add_timeline_event_draft`).
- **Tier 3:** Approval-gated (`request_publication_approval`, `publish_case`). Queues a row in `mcp_approvals` requiring human owner/editor sign-off.
- **Tier 4:** Prohibited (no SQL, shell, secrets, MFA changes, role elevation, or audit-log deletion).

## Compatibility
Only local endpoint and policy verification has been run in this build environment. Live client testing (ChatGPT, Claude, Grok, custom clients) requires owner HTTPS deployment and database configuration.
