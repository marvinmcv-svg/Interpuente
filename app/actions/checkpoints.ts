"use server";

import { and, eq, gte, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FALSE_FRIEND_ITEMS } from "@/content/drills";
import { withUser } from "@/db";
import { attempts, scenarios, terms } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { QUIZ_MIN_QUESTIONS, buildCheckpoint } from "@/lib/checkpoints";
import { PASS_MARK } from "@/lib/drills/catalog";
import { checkEthics } from "@/lib/drills/ethics";
import { passCheckpoint } from "@/lib/progress";

export type CheckpointResult =
  | { ok: true; score: number; passed: boolean; unlocked: number | null; correct?: Record<string, boolean> }
  | { ok: false; error: "invalid" | "not_current" };

/** Only the learner's current level has an open checkpoint. */
async function currentUser(level: number) {
  const user = await requireUser();
  return user.profile.currentLevel === level ? user : null;
}

const QuizSchema = z.object({
  level: z.union([z.literal(1), z.literal(2)]),
  answers: z
    .array(z.object({ kind: z.enum(["term", "abbr", "ethics", "false-friend"]), id: z.string(), choice: z.string() }))
    .min(QUIZ_MIN_QUESTIONS)
    .max(20),
});

export async function submitQuiz(input: { level: number; answers: { kind: string; id: string; choice: string }[] }): Promise<CheckpointResult> {
  const parsed = QuizSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { level, answers } = parsed.data;
  const user = await currentUser(level);
  if (!user) return { ok: false, error: "not_current" };
  if (new Set(answers.map((a) => `${a.kind}:${a.id}`)).size !== answers.length) return { ok: false, error: "invalid" };

  return withUser(user.id, async (tx) => {
    const termIds = answers.filter((a) => a.kind === "term" || a.kind === "abbr").map((a) => a.id);
    const valid = termIds.length
      ? await tx.select({ id: terms.id }).from(terms).where(and(inArray(terms.id, termIds), eq(terms.level, level), eq(terms.status, "published")))
      : [];
    if (valid.length !== termIds.length) return { ok: false as const, error: "invalid" as const };
    const correct: Record<string, boolean> = {};
    for (const a of answers) {
      if (a.kind === "term" || a.kind === "abbr") correct[a.id] = a.choice === a.id;
      else if (a.kind === "false-friend") {
        const item = FALSE_FRIEND_ITEMS.find((f) => f.id === a.id);
        if (!item || level !== 2) return { ok: false as const, error: "invalid" as const };
        correct[a.id] = Number(a.choice) === item.answerIndex;
      } else {
        if (level !== 1) return { ok: false as const, error: "invalid" as const };
        const r = await checkEthics(tx, a.id, Number(a.choice));
        if (!r) return { ok: false as const, error: "invalid" as const };
        correct[a.id] = r.correct;
      }
    }
    const score = Math.round((100 * Object.values(correct).filter(Boolean).length) / answers.length);
    const passed = score >= PASS_MARK;
    const unlocked = passed ? await passCheckpoint(tx, user.id, level, score) : null;
    revalidatePath("/", "layout");
    return { ok: true as const, score, passed, unlocked, correct };
  });
}

const DrillSetSchema = z.object({
  level: z.union([z.literal(3), z.literal(4)]),
  attemptIds: z.array(z.string().uuid()).min(1).max(40),
});

/**
 * Drill-set checkpoints: the attempts must be the learner's own, recent, and
 * cover every required item (all listed forms for level 3, every line of the
 * dialogue for level 4). The checkpoint score is their average.
 */
export async function submitDrillCheckpoint(input: { level: number; attemptIds: string[] }): Promise<CheckpointResult> {
  const parsed = DrillSetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { level, attemptIds } = parsed.data;
  const user = await currentUser(level);
  if (!user) return { ok: false, error: "not_current" };

  return withUser(user.id, async (tx) => {
    const checkpoint = await buildCheckpoint(tx, level);
    if (!checkpoint || (checkpoint.type !== "sight" && checkpoint.type !== "dialogue")) {
      return { ok: false as const, error: "invalid" as const };
    }
    const since = new Date(Date.now() - 3 * 3600 * 1000);
    const rows = await tx
      .select({ itemKey: attempts.itemKey, score: attempts.score, drill: attempts.drillType })
      .from(attempts)
      .where(and(inArray(attempts.id, attemptIds), eq(attempts.userId, user.id), gte(attempts.createdAt, since)));
    const required =
      checkpoint.type === "sight"
        ? checkpoint.scenarioIds.map((id) => `scenario:${id}:all`)
        : Array.from({ length: checkpoint.lineCount }, (_, i) => `scenario:${checkpoint.scenarioId}:${i}`);
    const drill = checkpoint.type === "sight" ? "sight-translation" : "record-replay";
    // Best score per required item.
    const best = new Map<string, number>();
    for (const r of rows) {
      if (r.drill !== drill || !r.itemKey || !required.includes(r.itemKey)) continue;
      best.set(r.itemKey, Math.max(best.get(r.itemKey) ?? 0, r.score ?? 0));
    }
    if (best.size !== required.length) return { ok: false as const, error: "invalid" as const };
    // Scenarios must still be published (RLS already hides drafts).
    const ids = checkpoint.type === "sight" ? checkpoint.scenarioIds : [checkpoint.scenarioId];
    const visible = await tx.select({ id: scenarios.id }).from(scenarios).where(inArray(scenarios.id, ids));
    if (visible.length !== ids.length) return { ok: false as const, error: "invalid" as const };
    const score = Math.round([...best.values()].reduce((a, b) => a + b, 0) / best.size);
    const passed = score >= PASS_MARK;
    const unlocked = passed ? await passCheckpoint(tx, user.id, level, score) : null;
    revalidatePath("/", "layout");
    return { ok: true as const, score, passed, unlocked };
  });
}
