"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { withUser } from "@/db";
import { examItems, profiles, scenarios, terms } from "@/db/schema";
import { getDrafter } from "@/lib/ai/draft";
import { llmProvider } from "@/lib/ai/claude";
import { runAiJob } from "@/lib/ai/jobs";
import { AiCapReachedError, AiNotConfiguredError } from "@/lib/ai/usage";
import { requireAdmin } from "@/lib/auth";
import { parseBatch, type ImportKind } from "@/lib/import";
import { isPendingInvite, sendInvite, type InviteErrorCode } from "@/lib/invites";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const KindSchema = z.enum(["terms", "scenarios", "exam_items"]);

export type ImportState = { status: "idle" } | { status: "done"; imported: number; errors: { row: number; message: string }[] };

export async function importBatch(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const admin = await requireAdmin();
  const kind = KindSchema.parse(formData.get("kind")) as ImportKind;
  const file = formData.get("file");
  let text = String(formData.get("text") ?? "");
  let format = z.enum(["csv", "json"]).catch("csv").parse(formData.get("format"));
  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000) return { status: "done", imported: 0, errors: [{ row: 0, message: "File is larger than 2 MB" }] };
    text = await file.text();
    if (file.name.toLowerCase().endsWith(".json")) format = "json";
    if (file.name.toLowerCase().endsWith(".csv")) format = "csv";
  }
  if (!text.trim()) return { status: "done", imported: 0, errors: [{ row: 0, message: "No content" }] };

  let imported = 0;
  const errors: { row: number; message: string }[] = [];
  await withUser(admin.id, async (tx) => {
    if (kind === "terms") {
      const batch = parseBatch("terms", format, text);
      errors.push(...batch.errors);
      if (batch.items.length) {
        const rows = await tx
          .insert(terms)
          .values(
            batch.items.map((i) => ({
              english: i.english,
              spanish: i.spanish,
              definition: i.definition ?? null,
              exampleEn: i.example_en ?? null,
              exampleEs: i.example_es ?? null,
              bodySystem: i.body_system ?? null,
              specialty: i.specialty ?? null,
              level: i.level,
              isFalseCognate: i.is_false_cognate,
              isAbbreviation: i.is_abbreviation,
              variants: i.variants ?? {},
              status: "draft" as const,
            })),
          )
          .onConflictDoNothing()
          .returning({ id: terms.id });
        imported = rows.length;
      }
    } else if (kind === "scenarios") {
      const batch = parseBatch("scenarios", format, text);
      errors.push(...batch.errors);
      if (batch.items.length) {
        const rows = await tx
          .insert(scenarios)
          .values(
            batch.items.map((i) => ({
              title: i.title,
              type: i.type,
              level: i.level,
              setting: i.setting ?? null,
              regionalVariant: i.regional_variant ?? null,
              lines: i.lines.map((l) => ({ ...l, audio_path: l.audio_path ?? null })),
              status: "draft" as const,
            })),
          )
          .returning({ id: scenarios.id });
        imported = rows.length;
      }
    } else {
      const batch = parseBatch("exam_items", format, text);
      errors.push(...batch.errors);
      if (batch.items.length) {
        const rows = await tx
          .insert(examItems)
          .values(
            batch.items.map((i) => ({
              domain: i.domain,
              question: i.question,
              options: i.options,
              answerIndex: i.answer_index,
              explanation: i.explanation ?? null,
              status: "draft" as const,
            })),
          )
          .returning({ id: examItems.id });
        imported = rows.length;
      }
    }
  });
  revalidatePath("/admin");
  return { status: "done", imported, errors };
}

const ReviewSchema = z.object({
  kind: KindSchema,
  id: z.string().uuid(),
  status: z.enum(["published", "rejected"]),
});

export async function setContentStatus(formData: FormData) {
  const admin = await requireAdmin();
  const { kind, id, status } = ReviewSchema.parse({
    kind: formData.get("kind"),
    id: formData.get("id"),
    status: formData.get("status"),
  });
  await withUser(admin.id, async (tx) => {
    if (kind === "terms") await tx.update(terms).set({ status }).where(eq(terms.id, id));
    else if (kind === "scenarios") await tx.update(scenarios).set({ status }).where(eq(scenarios.id, id));
    else await tx.update(examItems).set({ status }).where(eq(examItems.id, id));
  });
  revalidatePath("/admin");
}

export type GenerateState =
  | { status: "idle" }
  | { status: "done"; created: number }
  | { status: "error"; code: "cap" | "not_configured" | "failed" };

const GenerateSchema = z.object({
  topic: z.string().trim().min(2).max(200),
  count: z.coerce.number().int().min(1).max(20),
  level: z.coerce.number().int().min(1).max(5),
});

export async function generateDrafts(_prev: GenerateState, formData: FormData): Promise<GenerateState> {
  const admin = await requireAdmin();
  const input = GenerateSchema.safeParse({
    topic: formData.get("topic"),
    count: formData.get("count"),
    level: formData.get("level"),
  });
  if (!input.success) return { status: "error", code: "failed" };
  try {
    const existing = await withUser(admin.id, (tx) => tx.select({ english: terms.english }).from(terms));
    const result = await runAiJob(admin.id, "draft_terms", llmProvider() === "claude", async () => {
      const r = await getDrafter().draftTerms({ ...input.data, avoid: existing.map((e) => e.english) });
      return { value: r, costUsd: r.costUsd };
    });
    const rows = await withUser(admin.id, (tx) =>
      tx
        .insert(terms)
        .values(
          result.items.map((d) => ({
            english: d.english,
            spanish: d.spanish,
            definition: d.definition,
            exampleEn: d.example_en,
            exampleEs: d.example_es,
            bodySystem: d.body_system,
            specialty: d.specialty,
            level: input.data.level,
            isFalseCognate: d.is_false_cognate,
            isAbbreviation: d.is_abbreviation,
            variants: Object.values(d.variants).some(Boolean) ? { regional: d.variants } : {},
            status: "draft" as const,
          })),
        )
        .onConflictDoNothing()
        .returning({ id: terms.id }),
    );
    revalidatePath("/admin");
    return { status: "done", created: rows.length };
  } catch (err) {
    if (err instanceof AiCapReachedError) return { status: "error", code: "cap" };
    if (err instanceof AiNotConfiguredError) return { status: "error", code: "not_configured" };
    console.error("generateDrafts failed", err);
    return { status: "error", code: "failed" };
  }
}

export type InviteState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; code: InviteErrorCode };

/** Invites a colleague, or re-sends a pending invitation. */
export async function inviteUser(_prev: InviteState, formData: FormData): Promise<InviteState> {
  await requireAdmin();
  const email = z.string().trim().toLowerCase().email().safeParse(formData.get("email"));
  if (!email.success) return { status: "error", code: "invalid_email" };
  const h = await headers();
  const code = await sendInvite(email.data, h.get("origin") ?? `https://${h.get("host")}`);
  if (code) return { status: "error", code };
  revalidatePath("/admin");
  return { status: "sent", email: email.data };
}

/** Withdraws an invitation nobody has accepted. Never removes someone who has joined. */
export async function cancelInvite(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const auth = createSupabaseAdminClient().auth.admin;
  const { data } = await auth.getUserById(id);
  if (data.user && isPendingInvite(data.user)) {
    const { error } = await auth.deleteUser(id);
    if (error) throw error;
  }
  revalidatePath("/admin");
}

export async function setUserRole(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const role = z.enum(["admin", "learner"]).parse(formData.get("role"));
  if (id === admin.id) return; // don't demote yourself by accident
  await withUser(admin.id, (tx) => tx.update(profiles).set({ role }).where(inArray(profiles.id, [id])));
  revalidatePath("/admin");
}
