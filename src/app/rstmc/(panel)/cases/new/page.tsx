import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTaxonomies } from "@/lib/admin/queries";
import { requireSession } from "@/lib/admin/session";
import { roleCan } from "@/lib/admin/rbac";
import { createCaseAction } from "@/app/rstmc/actions/cases";
import { ActionForm } from "@/components/admin/action-form";

export const metadata: Metadata = { title: "New case", robots: { index: false, follow: false } };

export default async function NewCasePage() {
  const session = await requireSession();
  if (!roleCan(session.role, "content.create")) redirect("/rstmc/cases");
  const { categories, statuses } = await getTaxonomies();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
            <Link href="/rstmc/cases">Cases</Link> / New
          </p>
          <h1 style={{ fontSize: "var(--text-xl)" }}>Create a draft case</h1>
        </div>
      </div>

      <div className="notice" data-tone="neutral">
        A permanent Case ID and its QR identity payload are issued in the same transaction as this draft. The ID is
        final from this point: it cannot be edited, regenerated or reused, even if the title or status changes later.
        Nothing is public until an editor with publishing permission publishes it.
      </div>

      <div className="admin-card">
        <ActionForm action={createCaseAction} submitLabel="Create draft and issue Case ID">
          <div className="field">
            <label htmlFor="titleEn">Title (English)</label>
            <input id="titleEn" name="titleEn" type="text" required minLength={6} maxLength={200} />
          </div>
          <div className="field">
            <label htmlFor="summaryEn">Summary — used for the public card and the identity payload</label>
            <textarea id="summaryEn" name="summaryEn" rows={3} required minLength={20} maxLength={600} />
          </div>
          <div className="field">
            <label htmlFor="bodyEn">Editorial overview (optional)</label>
            <textarea id="bodyEn" name="bodyEn" rows={6} maxLength={20000} />
          </div>
          <div className="admin-grid">
            <div className="field">
              <label htmlFor="categoryId">Category</label>
              <select id="categoryId" name="categoryId" defaultValue="">
                <option value="">Unassigned</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="statusId">Status</label>
              <select id="statusId" name="statusId" defaultValue="">
                <option value="">Unassigned</option>
                {statuses.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="sensitivity">Sensitivity</label>
              <select id="sensitivity" name="sensitivity" defaultValue="low">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="startedOn">First documented date</label>
              <input id="startedOn" name="startedOn" type="date" />
            </div>
          </div>
        </ActionForm>
      </div>
    </>
  );
}
