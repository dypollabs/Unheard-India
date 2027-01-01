import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';
import { DEMO_CASES, DEMO_CATEGORIES, DEMO_DOCUMENTS, DEMO_FAQS, DEMO_PEOPLE, DEFAULT_HEATMAP_FORMULA } from './fixtures';

const ROLE_DEFINITIONS = [
  { id: 'role-owner', name: 'owner', description: 'Full platform ownership including security policy, roles, MFA reset, and Tier 3/4 approvals.' },
  { id: 'role-admin', name: 'administrator', description: 'Operational site administration excluding owner identity and global security policy.' },
  { id: 'role-editor', name: 'editor', description: 'Editorial review, case approvals, publication decisions, and submission moderation.' },
  { id: 'role-researcher', name: 'researcher', description: 'Draft creation, source attachment, timeline editing, and entity drafting.' },
  { id: 'role-reviewer', name: 'reviewer', description: 'Editorial review comments and quality checks without publication authority.' },
  { id: 'role-auditor', name: 'auditor', description: 'Read-only inspection of cases, workflow state, and append-only audit logs.' },
];

const PERMISSIONS = [
  'cases:read', 'cases:write', 'cases:review', 'cases:publish',
  'entities:write', 'sources:write', 'submissions:read', 'submissions:moderate',
  'exports:manage', 'settings:manage', 'mcp:manage', 'users:manage',
  'security:manage', 'audit:read',
];

async function main() {
  if (process.env.ALLOW_DEMO_FIXTURES !== 'true') {
    console.error('Refusing to seed illustrative demo fixtures without ALLOW_DEMO_FIXTURES=true.');
    process.exit(1);
  }
  const connectionString = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL_DIRECT (or DATABASE_URL) is required to seed PostgreSQL.');
    process.exit(1);
  }

  const pool = new Pool({ connectionString, max: 1 });
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const p of PERMISSIONS) {
      await client.query(
        'INSERT INTO permissions (key, description) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING',
        [p, `Permission: ${p}`],
      );
    }
    for (const role of ROLE_DEFINITIONS) {
      await client.query(
        'INSERT INTO roles (id, name, description) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
        [role.id, role.name, role.description],
      );
    }
    for (const p of PERMISSIONS) {
      await client.query(
        'INSERT INTO role_permissions (role_id, permission_key) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        ['role-owner', p],
      );
    }

    for (const [idx, cat] of DEMO_CATEGORIES.entries()) {
      await client.query(
        `INSERT INTO categories (slug, name_en, name_hi, description_en, description_hi, image_path, accent_token, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (slug) DO NOTHING`,
        [cat.slug, cat.name.en, cat.name.hi, cat.description.en, cat.description.hi, cat.imagePath, cat.accentToken, idx],
      );
    }

    // Seed all 36 Indian States/UTs from simplified GeoJSON metadata
    const geoRaw = await readFile(path.resolve(process.cwd(), 'public/data/india-states.json'), 'utf8');
    const geo = JSON.parse(geoRaw) as { features: Array<{ properties: { slug: string; name: string; kind: string } }> };
    for (const feat of geo.features) {
      const p = feat.properties;
      await client.query(
        `INSERT INTO locations (slug, name, kind, state_slug, state_name)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (slug) DO NOTHING`,
        [p.slug, p.name, p.kind.toLowerCase(), p.slug, p.name],
      );
    }

    await client.query(
      `INSERT INTO heatmap_formulas (version, weight_sensitivity, weight_pending_cases, weight_elapsed_time, notes, is_active, effective_date, created_by)
       VALUES ($1, $2, $3, $4, $5, true, $6, 'seed-script')
       ON CONFLICT (version) DO NOTHING`,
      [
        DEFAULT_HEATMAP_FORMULA.version,
        DEFAULT_HEATMAP_FORMULA.weights.sensitivity,
        DEFAULT_HEATMAP_FORMULA.weights.pendingCases,
        DEFAULT_HEATMAP_FORMULA.weights.elapsedTime,
        DEFAULT_HEATMAP_FORMULA.notes,
        DEFAULT_HEATMAP_FORMULA.effectiveDate,
      ],
    );

    for (const c of DEMO_CASES) {
      await client.query(
        `INSERT INTO media_assets (id, title, src, alt, caption, license, attribution, is_illustrative, verification_status, public_display_permitted)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'verified', $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          c.coverImage.id,
          c.coverImage.title,
          c.coverImage.src,
          c.coverImage.alt,
          c.coverImage.caption,
          c.coverImage.license,
          c.coverImage.attribution,
          c.coverImage.isIllustrative,
          c.coverImage.publicDisplayPermitted,
        ],
      );

      await client.query(
        `INSERT INTO cases (
          case_id, is_demo_fixture, workflow_state, status, sensitivity, title_en, title_hi,
          alternate_titles, short_description_en, short_description_hi, overview_en, overview_hi,
          limitations_en, limitations_hi, official_references, proceeding_statuses, key_facts, credits,
          year_started, date_started, cover_media_id, featured_rank, last_update_context_en, last_update_context_hi,
          qr_payload, qr_issued_at, published_at, last_updated_at
        ) VALUES ($1, true, 'published', $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13::jsonb, $14::jsonb, $15::jsonb, $16::jsonb, $17, $18, $19, $20, $21, $22, $23, $24, $25, $25)
        ON CONFLICT (case_id) DO NOTHING`,
        [
          c.caseId, c.status, c.sensitivity, c.title.en, c.title.hi,
          JSON.stringify(c.alternateTitles), c.shortDescription.en, c.shortDescription.hi,
          c.overview.en, c.overview.hi, c.limitationsNote.en, c.limitationsNote.hi,
          JSON.stringify(c.officialReferences), JSON.stringify(c.proceedingStatuses),
          JSON.stringify(c.keyFacts), JSON.stringify(c.credits),
          c.yearStarted, c.dateStarted, c.coverImage.id, c.featuredRank,
          c.lastUpdateContext.en, c.lastUpdateContext.hi, c.qrPayload, c.qrIssuedAt, c.lastUpdatedAt,
        ],
      );

      for (const slug of c.categorySlugs) {
        await client.query(
          'INSERT INTO case_categories (case_id, category_slug) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [c.caseId, slug],
        );
      }

      for (const loc of c.locations) {
        await client.query(
          `INSERT INTO locations (slug, name, name_hi, kind, state_slug, state_name, district_slug, district_name, latitude, longitude)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (slug) DO NOTHING`,
          [loc.slug, loc.name, loc.nameHi, loc.kind, loc.stateSlug, loc.stateName, loc.districtSlug, loc.districtName, loc.latitude, loc.longitude],
        );
        await client.query(
          `INSERT INTO case_locations (case_id, location_slug, route_order, role_label)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
          [c.caseId, loc.slug, loc.routeOrder ?? 0, loc.roleLabel ?? 'Associated site'],
        );
      }

      for (const br of c.branches) {
        await client.query(
          `INSERT INTO timeline_branches (id, case_id, key, label_en, label_hi, description, is_main, color_token, parent_branch_key, split_from_event_id, rejoin_to_event_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (id) DO NOTHING`,
          [br.id, c.caseId, br.key, br.label.en, br.label.hi, br.description, br.isMain, br.colorToken, br.parentBranchKey, br.splitFromEventId, br.rejoinToEventId],
        );
      }

      for (const ev of c.timeline) {
        await client.query(
          `INSERT INTO timeline_events (
            id, case_id, branch_key, parent_event_id, sort_order, event_date, end_date, date_precision, display_date, year,
            title_en, title_hi, summary_en, summary_hi, details_en, details_hi, event_type, claim_type,
            location_slug, location_label, people_names, organisations, source_ids, document_ids, media_ids, status_relevance
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21::jsonb,$22::jsonb,$23::jsonb,$24::jsonb,$25::jsonb,$26)
          ON CONFLICT (id) DO NOTHING`,
          [
            ev.id, ev.caseId, ev.branchKey, ev.parentEventId, ev.sortOrder, ev.eventDate, ev.endDate,
            ev.datePrecision, ev.displayDate, ev.year, ev.title.en, ev.title.hi, ev.summary.en, ev.summary.hi,
            ev.details.en, ev.details.hi, ev.eventType, ev.claimType, ev.locationSlug, ev.locationLabel,
            JSON.stringify(ev.peopleNames), JSON.stringify(ev.organisations), JSON.stringify(ev.sourceIds),
            JSON.stringify(ev.documentIds), JSON.stringify(ev.mediaIds), ev.statusRelevance,
          ],
        );
      }

      for (const src of c.sources) {
        await client.query(
          `INSERT INTO sources (id, case_id, citation_number, title, publisher, source_type, credibility, published_date, url, access_note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (id) DO NOTHING`,
          [src.id, c.caseId, src.citationNumber, src.title, src.publisher, src.sourceType, src.credibility, src.publishedDate, src.url, src.accessNote],
        );
      }

      for (const sh of c.statusHistory) {
        await client.query(
          `INSERT INTO case_status_history (id, case_id, status, effective_date, explanation, source_ref, event_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7)
           ON CONFLICT (id) DO NOTHING`,
          [sh.id, c.caseId, sh.status, sh.effectiveDate, sh.explanation, sh.sourceRef, sh.eventId],
        );
      }
    }

    for (const p of DEMO_PEOPLE) {
      await client.query(
        `INSERT INTO people (id, slug, full_name, documented_role, biography_en, biography_hi, biography_sources, is_demo_fixture)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,true)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.slug, p.fullName, p.documentedRole, p.biography.en, p.biography.hi, JSON.stringify(p.biographySources)],
      );
      for (const caseId of p.caseIds) {
        await client.query(
          'INSERT INTO case_people (case_id, person_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [caseId, p.id, p.documentedRole],
        );
      }
    }

    for (const doc of DEMO_DOCUMENTS) {
      await client.query(
        `INSERT INTO documents (id, title, document_type, issuing_authority, published_date, external_url, access_limitation, attribution, case_ids, state_slugs, is_demo_fixture)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,true)
         ON CONFLICT (id) DO NOTHING`,
        [doc.id, doc.title, doc.documentType, doc.issuingAuthority, doc.publishedDate, doc.externalUrl, doc.accessLimitation, doc.attribution, JSON.stringify(doc.caseIds), JSON.stringify(doc.stateSlugs)],
      );
    }

    for (const [idx, faq] of DEMO_FAQS.entries()) {
      await client.query(
        `INSERT INTO faq_items (id, topic, question_en, question_hi, answer_en, answer_hi, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (id) DO NOTHING`,
        [faq.id, faq.topic, faq.question.en, faq.question.hi, faq.answer.en, faq.answer.hi, idx],
      );
    }

    await client.query('COMMIT');
    console.log('Demo fixtures seeded successfully (guarded by ALLOW_DEMO_FIXTURES=true).');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

void main();
