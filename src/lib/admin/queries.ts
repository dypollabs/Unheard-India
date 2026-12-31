import { getRunner } from "@/db/client";

/** Private read models for the control panel. Never imported by public pages. */

export async function getTaxonomies() {
  const runner = await getRunner();
  const [categories, statuses] = await Promise.all([
    runner.query<{ id: string; slug: string; name_en: string }>("select id, slug, name_en from categories where is_active order by sort_order"),
    runner.query<{ id: string; slug: string; name_en: string; kind: string }>("select id, slug, name_en, kind from case_statuses where is_active order by sort_order"),
  ]);
  return { categories: categories.rows, statuses: statuses.rows };
}

export async function listAdminCases(query = "", workflow = "") {
  const runner = await getRunner();
  const params: unknown[] = [];
  const where: string[] = [];
  if (query) {
    params.push(`%${query.replace(/[%_]/g, " ")}%`);
    where.push(`(c.title_en ilike $${params.length} or c.permanent_id ilike $${params.length})`);
  }
  if (workflow) {
    params.push(workflow);
    where.push(`c.workflow_state = $${params.length}`);
  }
  const { rows } = await runner.query<{
    id: string; permanent_id: string; title_en: string; workflow_state: string; sensitivity: string;
    updated_at: Date; version: number; status_name: string | null; event_count: number; submission_ref: string | null;
  }>(
    `select c.id, c.permanent_id, c.title_en, c.workflow_state, c.sensitivity, c.updated_at, c.version,
            s.name_en as status_name,
            (select count(*)::int from timeline_events e where e.case_id = c.id) as event_count,
            null::text as submission_ref
       from cases c left join case_statuses s on s.id = c.status_id
      ${where.length ? `where ${where.join(" and ")}` : ""}
      order by c.updated_at desc limit 100`,
    params,
  );
  return rows;
}

export async function getAdminCase(id: string) {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    id: string; permanent_id: string; title_en: string; summary_en: string; body_en: string | null;
    category_id: string | null; status_id: string | null; sensitivity: string; started_on: string | null;
    workflow_state: string; version: number; cover_image_url: string | null; cover_image_alt: string | null;
    cover_image_credit: string | null; cover_is_illustrative: boolean; published_at: Date | null;
    last_editorial_update: Date | null; translation_status: string; is_demo: boolean;
    identity_hash: string | null; identity_issued_at: Date | null;
  }>(
    `select c.*, ci.payload_hash as identity_hash, ci.issued_at as identity_issued_at
       from cases c left join case_identities ci on ci.case_id = c.id
      where c.id = $1`,
    [id],
  );
  const record = rows[0];
  if (!record) return null;

  const [events, sources, changeLog, statusHistory, locations, credits, audit] = await Promise.all([
    runner.query<{ id: string; title_en: string; event_date: string | null; date_precision: string; confidence: string; is_public: boolean; citation_count: number }>(
      `select e.id, e.title_en, e.event_date::text, e.date_precision, e.confidence, e.is_public,
              (select count(*)::int from citations ci where ci.event_id = e.id) as citation_count
         from timeline_events e where e.case_id = $1 order by e.event_date asc nulls last, e.sort_order asc`,
      [id],
    ),
    runner.query<{ id: string; title: string; credibility: string; source_type: string; url: string | null }>(
      "select id, title, credibility, source_type, url from sources where case_id = $1 order by title",
      [id],
    ),
    runner.query<{ changed_at: Date; kind: string; summary: string }>(
      "select changed_at, kind, summary from case_change_log where case_id = $1 order by changed_at desc",
      [id],
    ),
    runner.query<{ changed_at: Date; name_en: string; explanation: string }>(
      `select h.changed_at, s.name_en, h.explanation from case_status_history h
         join case_statuses s on s.id = h.status_id where h.case_id = $1 order by h.changed_at asc`,
      [id],
    ),
    runner.query<{ id: string; name_en: string; kind: string; state_code: string | null }>(
      `select l.id, l.name_en, l.kind, l.state_code from case_locations cl join locations l on l.id = cl.location_id where cl.case_id = $1`,
      [id],
    ),
    runner.query<{ display_name: string; role: string }>("select display_name, role from case_credits where case_id = $1", [id]),
    runner.query<{ created_at: Date; action: string; actor_label: string | null; outcome: string }>(
      `select created_at, action, actor_label, outcome from audit_log
        where target_id = (select permanent_id from cases where id = $1) order by created_at desc limit 10`,
      [id],
    ),
  ]);

  return {
    record,
    events: events.rows,
    sources: sources.rows,
    changeLog: changeLog.rows,
    statusHistory: statusHistory.rows,
    locations: locations.rows,
    credits: credits.rows,
    audit: audit.rows,
  };
}

export async function listSubmissions(status = "") {
  const runner = await getRunner();
  const params: unknown[] = [];
  if (status) params.push(status);
  const { rows } = await runner.query<{
    id: string; reference: string; kind: string; name: string | null; email: string | null; message: string;
    case_reference: string | null; supporting_url: string | null; status: string; created_at: Date; reviewer_notes: string | null;
  }>(
    `select id, reference, kind, name, email, message, case_reference, supporting_url, status, created_at, reviewer_notes
       from submissions ${status ? "where status = $1" : ""} order by created_at desc limit 100`,
    params,
  );
  return rows;
}

export async function getAuditEntries(limit = 200) {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    id: string; created_at: Date; actor_type: string; actor_label: string | null; action: string;
    target_type: string | null; target_id: string | null; outcome: string; scope: string | null; metadata: unknown;
  }>(
    `select id, created_at, actor_type, actor_label, action, target_type, target_id, outcome, scope, metadata
       from audit_log order by created_at desc limit $1`,
    [Math.min(limit, 500)],
  );
  return rows;
}

export async function getAdminUsers() {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    id: string; username: string; display_name: string; role: string; is_active: boolean;
    totp_confirmed_at: Date | null; created_at: Date; active_sessions: number;
  }>(
    `select u.id, u.username, u.display_name, u.role, u.is_active, u.totp_confirmed_at, u.created_at,
            (select count(*)::int from admin_sessions s where s.user_id = u.id and s.revoked_at is null and s.absolute_expires_at > now()) as active_sessions
       from admin_users u order by u.created_at`,
  );
  return rows;
}

export async function getSessionList(userId?: string) {
  const runner = await getRunner();
  const { rows } = await runner.query<{
    id: string; user_id: string; username: string; created_at: Date; last_seen_at: Date; idle_expires_at: Date;
    absolute_expires_at: Date; revoked_at: Date | null; ip_hash: string | null; user_agent: string | null;
    mfa_verified_at: Date | null;
  }>(
    `select s.id, s.user_id, u.username, s.created_at, s.last_seen_at, s.idle_expires_at, s.absolute_expires_at,
            s.revoked_at, s.ip_hash, s.user_agent, s.mfa_verified_at
       from admin_sessions s join admin_users u on u.id = s.user_id
      ${userId ? "where s.user_id = $1" : ""}
      order by s.created_at desc limit 100`,
    userId ? [userId] : [],
  );
  return rows;
}

export async function getMcpOverview() {
  const runner = await getRunner();
  const [clients, keys, oauthClients, activity, tokens] = await Promise.all([
    runner.query<{ id: string; slug: string; name: string; provider: string; auth_type: string; scopes: string[]; status: string; last_used_at: Date | null; created_at: Date; revoked_at: Date | null }>(
      `select id, slug, name, provider, auth_type, scopes, status, last_used_at, created_at, revoked_at from mcp_clients order by created_at desc`,
    ),
    runner.query<{ id: string; client_id: string; label: string; key_prefix: string; scopes: string[]; created_at: Date; expires_at: Date | null; last_used_at: Date | null; revoked_at: Date | null }>(
      `select id, client_id, label, key_prefix, scopes, created_at, expires_at, last_used_at, revoked_at from mcp_api_keys order by created_at desc`,
    ),
    runner.query<{ client_id: string; client_name: string; redirect_uris: string[]; scopes: string[]; created_at: Date; revoked_at: Date | null }>(
      `select client_id, client_name, redirect_uris, scopes, created_at, revoked_at from oauth_clients order by created_at desc`,
    ),
    runner.query<{ created_at: Date; tool_name: string; outcome: string; client_id: string | null; duration_ms: number | null; error_code: string | null }>(
      `select created_at, tool_name, outcome, client_id, duration_ms, error_code from mcp_activity order by created_at desc limit 40`,
    ),
    runner.query<{ client_id: string; count: number; latest_expiry: Date | null }>(
      `select client_id, count(*)::int as count, max(expires_at) as latest_expiry from oauth_tokens
        where revoked_at is null and expires_at > now() group by client_id`,
    ),
  ]);
  return { clients: clients.rows, keys: keys.rows, oauthClients: oauthClients.rows, activity: activity.rows, tokens: tokens.rows };
}

export async function getHealth() {
  const runner = await getRunner();
  const [db, counts] = await Promise.all([
    runner.query<{ version: string }>("select version() as version"),
    runner.query<{
      cases: number; events: number; sources: number; documents: number; submissions: number;
      audit: number; mcp_clients: number; search_docs: number;
    }>(
      `select (select count(*) from cases)::int as cases,
              (select count(*) from timeline_events)::int as events,
              (select count(*) from sources)::int as sources,
              (select count(*) from documents)::int as documents,
              (select count(*) from submissions)::int as submissions,
              (select count(*) from audit_log)::int as audit,
              (select count(*) from mcp_clients)::int as mcp_clients,
              (select count(*) from search_documents)::int as search_docs`,
    ),
  ]);
  return { version: db.rows[0]?.version ?? "unknown", counts: counts.rows[0] };
}
