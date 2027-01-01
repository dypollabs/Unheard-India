import { notFound, redirect } from 'next/navigation';
import { getCurrentAdmin } from '@/server/auth';
import { ALLOWED_WORKFLOW_TRANSITIONS } from '@/server/workflow';

const VALID_SECTIONS: Record<string, { title: string; summary: string; schemaTable: string }> = {
  cases: {
    title: 'Cases & Permanent ID Management',
    summary: 'Assigns cryptographically random #UIXXYYZZ IDs, enforces immutable QR payloads, optimistic concurrency version checks, and the editorial workflow state machine.',
    schemaTable: 'cases, reserved_case_ids, case_versions, case_status_history',
  },
  timeline: {
    title: 'Timeline & Branch Editor',
    summary: 'Manages primary chronologies, parallel inquiry branches, split/rejoin relations, date precision flags, and claim classification labels.',
    schemaTable: 'timeline_branches, timeline_events',
  },
  people: {
    title: 'People & Roles',
    summary: 'Neutral profiles documenting public roles linked across cases without publishing private contact details or addresses.',
    schemaTable: 'people, case_people',
  },
  locations: {
    title: 'Locations & Geospatial Routes',
    summary: 'Manages States, UTs, districts, cities, and interstate multi-location case routes.',
    schemaTable: 'locations, case_locations',
  },
  documents: {
    title: 'Document Metadata Index',
    summary: 'Bibliographic metadata and SSRF-validated external publisher URLs. Does not mirror third-party PDFs.',
    schemaTable: 'documents',
  },
  sources: {
    title: 'Sources & Citations Registry',
    summary: 'Tracks Official, Primary Source, Independent Reporting, and Unverified provenance metadata.',
    schemaTable: 'sources',
  },
  submissions: {
    title: 'Public Submissions Moderation Queue',
    summary: 'Private moderation queue for new suggestions, corrections, and external links. Nothing becomes public automatically.',
    schemaTable: 'public_submissions, submission_moderation_events',
  },
  media: {
    title: 'Media Rights & Attribution Library',
    summary: 'Enforces licence records, attribution strings, illustrative-art flags, and public display permissions.',
    schemaTable: 'media_assets',
  },
  insights: {
    title: 'Heatmap Formula Versioning',
    summary: 'Controls versioned sensitivity, pending-ratio, and elapsed-time weights powering the India map.',
    schemaTable: 'heatmap_formulas',
  },
  exports: {
    title: 'PDF & Dataset Export Jobs',
    summary: 'Tracks server-side A4 editorial PDF dossiers and redacted JSON/CSV export jobs.',
    schemaTable: 'export_jobs',
  },
  users: {
    title: 'Admin Users, Roles & Permissions',
    summary: 'Owner-only RBAC management for Owner, Administrator, Editor, Researcher, Reviewer, and Auditor roles.',
    schemaTable: 'admin_users, roles, permissions, admin_user_roles',
  },
  security: {
    title: 'MFA, Sessions & Security Events',
    summary: 'Enforces mandatory TOTP authenticator enrollment, hashed single-use recovery codes, session revocation, and progressive lockout.',
    schemaTable: 'admin_sessions, mfa_recovery_codes, auth_rate_limits',
  },
  audit: {
    title: 'Append-Only Audit Trail',
    summary: 'Immutable operational log protected by PostgreSQL UPDATE/DELETE-blocking triggers across human admins and MCP clients.',
    schemaTable: 'audit_events',
  },
  settings: {
    title: 'Site Settings & Integrations',
    summary: 'Controls site-wide configuration, canonical domain, translation defaults, and optional integration status.',
    schemaTable: 'site_settings',
  },
};

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.mfaVerified) {
    redirect('/rstmc');
  }
  const { section } = await params;
  const info = VALID_SECTIONS[section];
  if (!info) notFound();

  return (
    <div className="space-y-6">
      <div className="border-b border-rule pb-5 space-y-1">
        <div className="font-mono text-xs text-saffron">/rstmc/{section}</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">{info.title}</h1>
        <p className="text-sm text-ink-secondary">{info.summary}</p>
      </div>

      <div className="bg-bg-elevated border border-rule rounded-2xl p-6 space-y-3 text-sm">
        <div>
          <span className="text-ink-muted">Backed PostgreSQL tables: </span>
          <code className="font-mono text-xs text-ink">{info.schemaTable}</code>
        </div>
        <div>
          <span className="text-ink-muted">Active permissions for your session: </span>
          <span className="font-mono text-xs text-chakra-indigo">{admin.permissions.join(', ')}</span>
        </div>
        {section === 'cases' ? (
          <div className="pt-3 border-t border-rule text-xs text-ink-secondary">
            Editorial workflow transitions: <code className="font-mono">{Object.keys(ALLOWED_WORKFLOW_TRANSITIONS).join(' → ')}</code>
          </div>
        ) : null}
      </div>
    </div>
  );
}
