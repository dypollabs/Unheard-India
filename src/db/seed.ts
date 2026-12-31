/**
 * Demo seed. Runs only when the archive is empty, and only when
 * SEED_DEMO_DATA is enabled. Every record it writes is fictional and flagged
 * `isDemo`, which the public UI renders as a permanent notice. See
 * docs/EDITORIAL.md before replacing this with researched content.
 */
import type { Database, SqlRunner } from "./client";
import {
  caseAliases,
  caseChangeLog,
  caseCredits,
  caseIdentities,
  caseLocations,
  caseOrganisations,
  casePeople,
  caseStatusHistory,
  cases,
  caseStatuses,
  categories,
  citations,
  contributors,
  documents,
  faqEntries,
  featuredItems,
  locations,
  mediaAssets,
  organisations,
  people,
  relatedCases,
  sources,
  timelineBranches,
  timelineEvents,
  timelineHighlights,
  yearlyOverviews,
} from "./schema";
import {
  seedCases,
  seedCategories,
  seedFaq,
  seedPeople,
  seedStatuses,
  seedTimelineHighlights,
  seedYearOverviews,
} from "./seed-data";
import { buildIdentityPayload, generateCaseId, caseUrlPath } from "@/lib/ids";
import { hashPayload, sha256 } from "@/lib/crypto";
import { config } from "@/lib/env";
import { refreshSearchIndex } from "@/lib/search";
import { logger } from "@/lib/logger";
import { indiaStates } from "@/lib/india";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function seedIfEmpty(db: Database, runner: SqlRunner): Promise<boolean> {
  if (!config.seedDemoData) return false;
  const existing = (await runner.query<{ count: string }>("select count(*)::text as count from cases")).rows[0];
  if (Number(existing?.count ?? 0) > 0) return false;
  await seedDemoData(db, runner);
  return true;
}

export async function seedDemoData(db: Database, runner: SqlRunner): Promise<void> {
  logger.info("seed.start");

  /* ---------------------------------------------------------- taxonomy */
  const categoryRows = await db
    .insert(categories)
    .values(
      seedCategories.map((c, index) => ({
        slug: c.slug,
        nameEn: c.nameEn,
        nameHi: c.nameHi,
        descriptionEn: c.description,
        illustration: c.illustration,
        accent: c.accent,
        sortOrder: index,
      })),
    )
    .returning({ id: categories.id, slug: categories.slug });
  const categoryBySlug = new Map(categoryRows.map((r) => [r.slug, r.id]));

  const statusRows = await db
    .insert(caseStatuses)
    .values(
      seedStatuses.map((s, index) => ({
        slug: s.slug,
        nameEn: s.nameEn,
        nameHi: s.nameHi,
        definitionEn: s.definitionEn,
        kind: s.kind as "ongoing" | "unresolved" | "concluded" | "under_review" | "other",
        sortOrder: index,
      })),
    )
    .returning({ id: caseStatuses.id, slug: caseStatuses.slug });
  const statusBySlug = new Map(statusRows.map((r) => [r.slug, r.id]));

  /* ------------------------------------------------------------- people */
  const personRows = await db
    .insert(people)
    .values(
      seedPeople.map((p) => ({
        slug: p.slug,
        nameEn: p.nameEn,
        summaryEn: p.summaryEn,
        bioEn: p.bio,
        isPublished: true,
        isDemo: true,
      })),
    )
    .returning({ id: people.id, slug: people.slug });
  const personBySlug = new Map(personRows.map((r) => [r.slug, r.id]));

  const contributorRows = await db
    .insert(contributors)
    .values([
      { slug: "editorial-desk", displayName: "Unheard India Editorial Desk (placeholder)", isPlaceholder: true },
      { slug: "research-pool", displayName: "Research pool — names to be supplied (placeholder)", isPlaceholder: true },
      { slug: "review-pool", displayName: "Review pool — names to be supplied (placeholder)", isPlaceholder: true },
    ])
    .returning({ id: contributors.id, slug: contributors.slug });
  const contributorBySlug = new Map(contributorRows.map((r) => [r.slug, r.id]));

  /* ---------------------------------------------------------- geography */
  const locationValues = new Map<string, { slug: string; nameEn: string; kind: "state" | "district" | "city" | "place"; stateCode: string; lat?: number; lng?: number }>();
  for (const c of seedCases) {
    for (const stateCode of c.states) {
      const slug = stateCode.toLowerCase();
      if (!locationValues.has(slug)) {
        locationValues.set(slug, { slug, nameEn: stateCode, kind: "state", stateCode });
      }
    }
    for (const loc of c.locations) {
      const slug = `${slugify(loc.name)}-${loc.stateCode.toLowerCase().replace("in-", "")}`;
      if (!locationValues.has(slug)) {
        locationValues.set(slug, { slug, nameEn: loc.name, kind: loc.kind, stateCode: loc.stateCode, lat: loc.lat, lng: loc.lng });
      }
    }
  }
  const stateNameByCode = new Map(indiaStates.map((s) => [s.code, s.nameEn]));
  const stateLocValues = Array.from(locationValues.values()).map((l) => ({
    slug: l.slug,
    nameEn: l.kind === "state" ? stateNameByCode.get(l.stateCode) ?? l.stateCode : l.nameEn,
    kind: l.kind,
    stateCode: l.stateCode,
    latitude: l.lat ?? null,
    longitude: l.lng ?? null,
  }));
  const locationRows = await db
    .insert(locations)
    .values(stateLocValues)
    .returning({ id: locations.id, slug: locations.slug, stateCode: locations.stateCode, kind: locations.kind });
  const locationBySlug = new Map(locationRows.map((r) => [r.slug, r.id]));

  /* -------------------------------------------------------------- cases */
  const caseIdByKey = new Map<string, string>();
  const caseMeta = new Map<string, { permanentId: string; id: string }>();

  for (const c of seedCases) {
    let permanentId = generateCaseId();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const clash = await runner.query<{ one: number }>("select 1 as one from cases where permanent_id = $1", [permanentId]);
      if (clash.rows.length === 0) break;
      permanentId = generateCaseId();
    }

    const [inserted] = await db
      .insert(cases)
      .values({
        permanentId,
        titleEn: c.titleEn,
        titleHi: c.titleHi,
        summaryEn: c.summaryEn,
        summaryHi: c.summaryHi,
        bodyEn: c.bodyEn,
        categoryId: categoryBySlug.get(c.category) ?? null,
        statusId: statusBySlug.get(c.status) ?? null,
        sensitivity: c.sensitivity,
        priorityScore: c.sensitivity === "high" ? "72.50" : c.sensitivity === "medium" ? "48.00" : "21.00",
        coverImageUrl: c.cover.url,
        coverImageAlt: c.cover.alt,
        coverImageCredit: c.cover.credit,
        coverIsIllustrative: true,
        startedOn: c.startedOn,
        lastEventOn: c.lastEventOn,
        lastEditorialUpdate: new Date(c.lastEditorialUpdate),
        workflowState: "published",
        publishedAt: new Date(c.lastEditorialUpdate),
        translationStatus: c.titleHi ? "verified" : "missing",
        seoTitle: `${c.titleEn} — Unheard India`,
        seoDescription: c.summaryEn.slice(0, 300),
        isDemo: true,
        createdBy: "seed",
      })
      .returning({ id: cases.id, permanentId: cases.permanentId });

    caseIdByKey.set(c.key, inserted.id);
    caseMeta.set(c.key, { id: inserted.id, permanentId: inserted.permanentId });

    // Permanent identity is issued once, with a pinned payload hash.
    const payload = buildIdentityPayload({
      permanentId,
      siteUrl: config.siteUrl,
      shortDescription: c.summaryEn,
      titleAtIssue: c.titleEn,
    });
    await db.insert(caseIdentities).values({
      caseId: inserted.id,
      permanentId,
      canonicalUrlPath: caseUrlPath(permanentId),
      shortDescription: payload.description,
      payload,
      payloadHash: hashPayload(payload),
      issuedBy: "seed",
    });

    await db.insert(caseAliases).values([
      { caseId: inserted.id, alias: c.titleEn.toLowerCase() },
      { caseId: inserted.id, alias: `${c.titleEn} case` },
    ]);
    await db.insert(caseAliases).values({ caseId: inserted.id, alias: permanentId.replace("#", ""), locale: "id" });

    // Cover media carries provenance, rights and an illustrative flag.
    await db.insert(mediaAssets).values({
      caseId: inserted.id,
      url: c.cover.url,
      kind: "photograph",
      altEn: c.cover.alt,
      captionEn: "Illustrative image supplied for this demonstration record; it is not documentary evidence.",
      credit: c.cover.credit,
      rightsNote: "Generated illustration — proprietary to the demonstration build.",
      provenance: "Generated for demonstration purposes; not a photograph of any real scene.",
      isIllustrative: true,
    });

    // Locations: the case is attached to every documented state/city.
    const linkedLocations = new Set<string>();
    for (const stateCode of c.states) linkedLocations.add(stateCode.toLowerCase());
    for (const loc of c.locations) linkedLocations.add(`${slugify(loc.name)}-${loc.stateCode.toLowerCase().replace("in-", "")}`);
    await db.insert(caseLocations).values(
      Array.from(linkedLocations)
        .filter((slug) => locationBySlug.has(slug))
        .map((slug) => ({ caseId: inserted.id, locationId: locationBySlug.get(slug)!, roleEn: "Documented in the record" })),
    );

    await db.insert(casePeople).values(
      c.people
        .filter((p) => personBySlug.has(p.slug))
        .map((p) => ({ caseId: inserted.id, personId: personBySlug.get(p.slug)!, roleEn: p.role, claimStatus: p.claimStatus })),
    );

    const orgRows = await db
      .insert(organisations)
      .values(c.organisations.map((o) => ({ slug: `${slugify(o.name)}`, name: o.name, kind: o.kind })))
      .onConflictDoNothing()
      .returning({ id: organisations.id, name: organisations.name });
    const allOrgs = await db.select({ id: organisations.id, name: organisations.name }).from(organisations);
    const orgByName = new Map(allOrgs.map((o) => [o.name, o.id]));
    void orgRows;
    await db.insert(caseOrganisations).values(
      c.organisations.map((o) => ({ caseId: inserted.id, organisationId: orgByName.get(o.name)!, roleEn: o.role })),
    );

    // Branches
    const branchByKey = new Map<string, string>();
    if (c.branches?.length) {
      const branchRows = await db
        .insert(timelineBranches)
        .values(
          c.branches.map((b, index) => ({
            caseId: inserted.id,
            labelEn: b.label,
            kind: b.kind,
            descriptionEn: b.description,
            sortOrder: index,
          })),
        )
        .returning({ id: timelineBranches.id, labelEn: timelineBranches.labelEn });
      c.branches.forEach((b, index) => branchByKey.set(b.key, branchRows[index].id));
    }

    // Sources first, so citations can reference them.
    const sourceRows = await db
      .insert(sources)
      .values(
        c.sources.map((s) => ({
          caseId: inserted.id,
          title: s.title,
          sourceType: s.sourceType,
          credibility: s.credibility,
          publisher: s.publisher,
          url: s.url ?? null,
          publishedOn: s.publishedOn ?? null,
          accessedOn: s.accessedOn ?? null,
          note: s.note ?? null,
        })),
      )
      .returning({ id: sources.id });

    // Events + citations + event locations
    for (let index = 0; index < c.events.length; index += 1) {
      const e = c.events[index];
      const [eventRow] = await db
        .insert(timelineEvents)
        .values({
          caseId: inserted.id,
          branchId: e.branch ? branchByKey.get(e.branch) ?? null : null,
          eventDate: e.date,
          datePrecision: e.precision,
          dateLabel: e.dateLabel ?? null,
          titleEn: e.title,
          descriptionEn: e.description,
          eventType: e.eventType,
          confidence: e.confidence,
          sortOrder: index,
        })
        .returning({ id: timelineEvents.id });

      const citeValues = (e.cites ?? [])
        .filter((sourceIndex) => sourceRows[sourceIndex])
        .map((sourceIndex) => ({
          caseId: inserted.id,
          sourceId: sourceRows[sourceIndex].id,
          eventId: eventRow.id,
          locator: "Demonstration extract",
        }));
      if (citeValues.length) await db.insert(citations).values(citeValues);
    }

    // Event-location links (first documented location for every event).
    const firstCitySlug = c.locations.find((l) => l.kind !== "place")
      ? `${slugify(c.locations[0].name)}-${c.locations[0].stateCode.toLowerCase().replace("in-", "")}`
      : null;
    if (firstCitySlug && locationBySlug.has(firstCitySlug)) {
      await runner.query(
        `insert into event_locations (event_id, location_id)
         select e.id, $2::uuid from timeline_events e where e.case_id = $1
         on conflict do nothing`,
        [inserted.id, locationBySlug.get(firstCitySlug)],
      );
    }

    if (c.documents?.length) {
      await db.insert(documents).values(
        c.documents.map((d) => ({
          caseId: inserted.id,
          title: d.title,
          docType: d.docType,
          issuingAuthority: d.issuingAuthority,
          publisher: d.publisher,
          externalUrl: d.externalUrl,
          documentDate: d.documentDate ?? null,
          accessedOn: "2025-10-01",
          locationId: firstCitySlug ? locationBySlug.get(firstCitySlug) ?? null : null,
          linkStatus: "ok",
        })),
      );
    }

    await db.insert(caseStatusHistory).values(
      c.statusHistory.map((h) => ({
        caseId: inserted.id,
        statusId: statusBySlug.get(h.status)!,
        changedAt: new Date(h.changedAt),
        explanation: h.explanation,
      })),
    );

    await db.insert(caseChangeLog).values(
      c.changeLog.map((entry) => ({
        caseId: inserted.id,
        changedAt: new Date(entry.changedAt),
        kind: entry.kind,
        summary: entry.summary,
        correctionNote: entry.correctionNote ?? null,
        isPublic: true,
        actorId: "editorial-desk",
      })),
    );

    await db.insert(caseCredits).values([
      { caseId: inserted.id, contributorId: contributorBySlug.get("research-pool")!, role: "Researcher", displayName: "Research pool — names to be supplied (placeholder)" },
      { caseId: inserted.id, contributorId: contributorBySlug.get("editorial-desk")!, role: "Editor", displayName: "Unheard India Editorial Desk (placeholder)" },
    ]);

    if (c.featured) {
      await db.insert(featuredItems).values({
        slot: "hero",
        caseId: inserted.id,
        sortOrder: caseIdByKey.size - 1,
      });
    }
  }

  /* -------------------------------------------------- related cases */
  for (const c of seedCases) {
    for (const relatedKey of c.related ?? []) {
      const from = caseIdByKey.get(c.key);
      const to = caseIdByKey.get(relatedKey);
      if (!from || !to) continue;
      await db.insert(relatedCases).values({ caseId: from, relatedCaseId: to, kind: "curated", reason: "Curated by the editorial desk" }).onConflictDoNothing();
      await db.insert(relatedCases).values({ caseId: to, relatedCaseId: from, kind: "inferred", reason: "Shares a documented location or person with this case" }).onConflictDoNothing();
    }
  }

  /* -------------------------------------- national timeline / year pages */
  await db.insert(timelineHighlights).values(
    seedTimelineHighlights.map((h, index) => ({
      year: h.year,
      labelEn: h.labelEn,
      caseId: h.caseKey ? caseIdByKey.get(h.caseKey) ?? null : null,
      sortOrder: index,
    })),
  );
  await db.insert(yearlyOverviews).values(seedYearOverviews);
  await db.insert(faqEntries).values(
    seedFaq.map((f, index) => ({
      topic: f.topic,
      questionEn: f.q,
      answerEn: f.a,
      sortOrder: index,
    })),
  );

  await runner.query(
    `insert into site_settings (key, value) values
       ('archive.notice', $1::jsonb),
       ('site.contact', $2::jsonb),
       ('site.social', $3::jsonb)
     on conflict (key) do update set value = excluded.value`,
    [
      JSON.stringify({ demoData: true, text: "This deployment is running on fictional demonstration records." }),
      JSON.stringify({
        corrections: "corrections@example.invalid",
        submissions: "submissions@example.invalid",
        media: "media@example.invalid",
        general: "hello@example.invalid",
        note: "Placeholder addresses — replace with real channels before launch.",
      }),
      JSON.stringify({ note: "No social accounts have been verified. Links are placeholders and must be replaced.", links: [] }),
    ],
  );

  const indexCount = await refreshSearchIndex(runner);
  logger.info("seed.complete", { cases: seedCases.length, searchDocuments: indexCount, fingerprint: sha256(String(Date.now())) });
}
