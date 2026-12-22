"use server";

import { and, desc, eq, gte, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withUser } from "@/db";
import { attempts, deckTerms, examAttempts, examChecklist, type DomainResult } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getOrCreatePersonalDeck } from "@/lib/decks";
import {
  CHECKLIST_ITEMS,
  EXAM_DOMAINS,
  ORAL_DRILLS,
  ORAL_PASS,
  ORAL_VARIANTS,
  WRITTEN_GRACE_MS,
  WRITTEN_PASS,
  drawOralUnits,
  drawWrittenItems,
  writtenDeadline,
  writtenItems,
} from "@/lib/exam";
import { termsInText } from "@/lib/progress";

export type ExamActionResult = { ok: true } | { ok: false; error: "invalid" | "not_found" | "finished" | "incomplete" | "no_content" };

/** Starts a written mock, or resumes one that is still within its time. */
export async function startWrittenMock() {
  const user = await requireUser();
  const id = await withUser(user.id, async (tx) => {
    const [open] = await tx
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.userId, user.id), eq(examAttempts.type, "written"), isNull(examAttempts.finishedAt)))
      .orderBy(desc(examAttempts.startedAt))
      .limit(1);
    if (open && writtenDeadline(open).getTime() + WRITTEN_GRACE_MS > Date.now()) return open.id;
    const itemIds = await drawWrittenItems(tx);
    if (!itemIds.length) return null;
    const [row] = await tx
      .insert(examAttempts)
      .values({ userId: user.id, type: "written", variant: "full", details: { kind: "written", itemIds } })
      .returning({ id: examAttempts.id });
    return row!.id;
  });
  if (!id) redirect("/exam?empty=written");
  redirect(`/exam/written/${id}`);
}

const WrittenSchema = z.object({
  id: z.string().uuid(),
  answers: z.record(z.string().uuid(), z.number().int().min(0).max(9).nullable()),
});

/**
 * Grades a written mock. Unanswered questions count as wrong. Glossary terms in
 * the missed questions go to the learner's personal deck (the flashcard queue).
 */
export async function submitWrittenMock(input: { id: string; answers: Record<string, number | null> }): Promise<ExamActionResult> {
  const parsed = WrittenSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await requireUser();
  const result = await withUser(user.id, async (tx): Promise<ExamActionResult> => {
    const [row] = await tx
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.id, parsed.data.id), eq(examAttempts.userId, user.id), eq(examAttempts.type, "written")));
    if (!row || row.details?.kind !== "written") return { ok: false, error: "not_found" };
    if (row.finishedAt) return { ok: false, error: "finished" };

    const items = await writtenItems(tx, row.details.itemIds);
    const answers: Record<string, number | null> = {};
    const byDomain: Record<string, DomainResult> = Object.fromEntries(EXAM_DOMAINS.map((d) => [d, { correct: 0, total: 0 }]));
    const missedText: string[] = [];
    let correct = 0;
    for (const item of items) {
      const choice = parsed.data.answers[item.id] ?? null;
      answers[item.id] = choice;
      const d = byDomain[item.domain]!;
      d.total += 1;
      if (choice === item.answerIndex) {
        d.correct += 1;
        correct += 1;
      } else {
        missedText.push([item.question, item.options[item.answerIndex], item.explanation].filter(Boolean).join("\n"));
      }
    }
    for (const d of Object.values(byDomain)) d.score = d.total ? Math.round((100 * d.correct) / d.total) : 0;
    const score = items.length ? Math.round((1000 * correct) / items.length) / 10 : 0;

    // Missed terms feed the flashcard queue.
    const added = new Map<string, string>();
    for (const text of missedText) {
      for (const t of await termsInText(tx, text, 3)) if (added.size < 12) added.set(t.id, t.english);
    }
    if (added.size) {
      const deck = await getOrCreatePersonalDeck(tx, user.id);
      await tx
        .insert(deckTerms)
        .values([...added.keys()].map((termId) => ({ deckId: deck.id, termId })))
        .onConflictDoNothing();
    }

    const deadline = writtenDeadline(row).getTime();
    await tx
      .update(examAttempts)
      .set({
        score,
        passed: score >= WRITTEN_PASS,
        resultsByDomain: byDomain,
        finishedAt: new Date(Math.min(Date.now(), deadline + WRITTEN_GRACE_MS)),
        details: { ...row.details, answers, addedTermIds: [...added.keys()] },
      })
      .where(eq(examAttempts.id, row.id));
    return { ok: true };
  });
  revalidatePath("/exam");
  revalidatePath(`/exam/written/${parsed.data.id}`);
  return result;
}

/** Starts an oral mock: the full format, or a short practice run. */
export async function startOralMock(formData: FormData) {
  const variant = z.enum(ORAL_VARIANTS).catch("full").parse(formData.get("variant"));
  const user = await requireUser();
  const id = await withUser(user.id, async (tx) => {
    const units = await drawOralUnits(tx, variant);
    if (!units.some((u) => u.kind === "consecutive")) return null;
    const [row] = await tx
      .insert(examAttempts)
      .values({ userId: user.id, type: "oral", variant, details: { kind: "oral", units } })
      .returning({ id: examAttempts.id });
    return row!.id;
  });
  if (!id) redirect("/exam?empty=oral");
  redirect(`/exam/oral/${id}`);
}

const OralSchema = z.object({ id: z.string().uuid(), attemptIds: z.array(z.string().uuid()).min(1).max(120) });

/**
 * Grades an oral mock from the scored attempts of its items. Each mini-scenario
 * scores the average of its lines; the mock scores the average of its units, so
 * every scenario and every sight translation counts the same.
 */
export async function finishOralMock(input: { id: string; attemptIds: string[] }): Promise<ExamActionResult> {
  const parsed = OralSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await requireUser();
  const result = await withUser(user.id, async (tx): Promise<ExamActionResult> => {
    const [row] = await tx
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.id, parsed.data.id), eq(examAttempts.userId, user.id), eq(examAttempts.type, "oral")));
    if (!row || row.details?.kind !== "oral") return { ok: false, error: "not_found" };
    if (row.finishedAt) return { ok: false, error: "finished" };

    const rows = await tx
      .select({ id: attempts.id, itemKey: attempts.itemKey, score: attempts.score, drill: attempts.drillType, at: attempts.createdAt })
      .from(attempts)
      .where(
        and(
          inArray(attempts.id, parsed.data.attemptIds),
          eq(attempts.userId, user.id),
          gte(attempts.createdAt, row.startedAt),
          inArray(attempts.drillType, [ORAL_DRILLS.consecutive, ORAL_DRILLS.sight]),
        ),
      );
    // The latest attempt per item counts.
    const latest = new Map<string, { score: number; at: number }>();
    for (const r of rows) {
      if (!r.itemKey) continue;
      const prev = latest.get(r.itemKey);
      if (!prev || r.at.getTime() > prev.at) latest.set(r.itemKey, { score: r.score ?? 0, at: r.at.getTime() });
    }
    const units = row.details.units;
    if (!units.every((u) => u.items.every((k) => latest.has(k)))) return { ok: false, error: "incomplete" };

    const unitScores = units.map((u) => Math.round(u.items.reduce((s, k) => s + latest.get(k)!.score, 0) / u.items.length));
    const section = (kind: "consecutive" | "sight"): DomainResult => {
      const scores = units.map((u, i) => (u.kind === kind ? unitScores[i]! : null)).filter((s): s is number => s !== null);
      return {
        correct: scores.filter((s) => s >= ORAL_PASS).length,
        total: scores.length,
        score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
      };
    };
    const resultsByDomain: Record<string, DomainResult> = { consecutive: section("consecutive") };
    if (units.some((u) => u.kind === "sight")) resultsByDomain.sight = section("sight");
    const score = Math.round((10 * unitScores.reduce((a, b) => a + b, 0)) / unitScores.length) / 10;

    await tx
      .update(examAttempts)
      .set({
        score,
        passed: score >= ORAL_PASS,
        resultsByDomain,
        finishedAt: new Date(),
        details: { ...row.details, attemptIds: rows.map((r) => r.id), unitScores },
      })
      .where(eq(examAttempts.id, row.id));
    return { ok: true };
  });
  revalidatePath("/exam");
  revalidatePath(`/exam/oral/${parsed.data.id}`);
  return result;
}

const ChecklistSchema = z.object({ item: z.enum(CHECKLIST_ITEMS), checked: z.boolean() });

export async function setChecklistItem(input: { item: string; checked: boolean }): Promise<ExamActionResult> {
  const parsed = ChecklistSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await requireUser();
  await withUser(user.id, async (tx) => {
    if (parsed.data.checked) {
      await tx.insert(examChecklist).values({ userId: user.id, item: parsed.data.item }).onConflictDoNothing();
    } else {
      await tx.delete(examChecklist).where(and(eq(examChecklist.userId, user.id), eq(examChecklist.item, parsed.data.item)));
    }
  });
  revalidatePath("/exam/checklist");
  revalidatePath("/exam");
  return { ok: true };
}
