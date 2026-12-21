"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DOSE_ITEMS, FALSE_FRIEND_ITEMS, type DoseField } from "@/content/drills";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { drillById, isDrillUnlocked } from "@/lib/drills/catalog";
import { checkEthics } from "@/lib/drills/ethics";
import { looseNormalize } from "@/lib/drills/text";
import { recordAttempt, unlockedLevel } from "@/lib/progress";

async function userFor(drill: string) {
  const user = await requireUser();
  const def = drillById(drill);
  if (!def || !isDrillUnlocked(def, unlockedLevel(user.profile))) return null;
  return user;
}

const EthicsSchema = z.object({ scenarioId: z.string().uuid(), choice: z.number().int().min(0).max(50) });

export async function answerEthics(input: { scenarioId: string; choice: number }) {
  const user = await userFor("ethics");
  const parsed = EthicsSchema.safeParse(input);
  if (!user || !parsed.success) return { ok: false as const };
  return withUser(user.id, async (tx) => {
    const result = await checkEthics(tx, parsed.data.scenarioId, parsed.data.choice);
    if (!result) return { ok: false as const };
    const attempt = await recordAttempt(tx, user.id, {
      drillType: "ethics",
      itemKey: `scenario:${parsed.data.scenarioId}:ethics`,
      scenarioId: parsed.data.scenarioId,
      score: result.correct ? 100 : 0,
    });
    revalidatePath("/", "layout");
    return { ok: true as const, ...result, xp: attempt.xp };
  });
}

const DoseSchema = z.object({
  itemId: z.string(),
  answers: z.object({ drug: z.string(), dose: z.string(), frequency: z.string(), route: z.string() }),
});

/** Exact match after normalization (case, accents, punctuation, spacing) against the accepted answers. */
export async function checkDose(input: { itemId: string; answers: Record<DoseField, string> }) {
  const user = await userFor("catch-the-dose");
  const parsed = DoseSchema.safeParse(input);
  const item = parsed.success ? DOSE_ITEMS.find((d) => d.id === parsed.data.itemId) : undefined;
  if (!user || !parsed.success || !item) return { ok: false as const };
  const fields: DoseField[] = ["drug", "dose", "frequency", "route"];
  const results = Object.fromEntries(
    fields.map((f) => {
      const given = looseNormalize(parsed.data.answers[f]);
      const correct = item.answer[f].some((a) => looseNormalize(a) === given);
      // Show the form that appears in the sentence (falls back to the first accepted answer).
      const text = ` ${looseNormalize(item.text)} `;
      const expected = item.answer[f].find((a) => text.includes(` ${looseNormalize(a)} `)) ?? item.answer[f][0]!;
      return [f, { correct, expected }];
    }),
  ) as Record<DoseField, { correct: boolean; expected: string }>;
  const right = fields.filter((f) => results[f].correct).length;
  const attempt = await withUser(user.id, (tx) =>
    recordAttempt(tx, user.id, {
      drillType: "catch-the-dose",
      itemKey: `content:dose:${item.id}`,
      sourceText: item.text,
      sourceLang: item.language,
      score: right * 25,
    }),
  );
  revalidatePath("/", "layout");
  return { ok: true as const, results, text: item.text, xp: attempt.xp };
}

const FalseFriendSchema = z.object({ itemId: z.string(), choice: z.number().int().min(0).max(10) });

export async function answerFalseFriend(input: { itemId: string; choice: number }) {
  const user = await userFor("false-friends");
  const parsed = FalseFriendSchema.safeParse(input);
  const item = parsed.success ? FALSE_FRIEND_ITEMS.find((i) => i.id === parsed.data.itemId) : undefined;
  if (!user || !parsed.success || !item) return { ok: false as const };
  const correct = parsed.data.choice === item.answerIndex;
  const attempt = await withUser(user.id, (tx) =>
    recordAttempt(tx, user.id, {
      drillType: "false-friends",
      itemKey: `content:false-friends:${item.id}`,
      sourceText: item.sentence,
      sourceLang: item.language,
      score: correct ? 100 : 0,
    }),
  );
  revalidatePath("/", "layout");
  return { ok: true as const, correct, answerIndex: item.answerIndex, explanation: item.explanation, xp: attempt.xp };
}

const SpeedSchema = z.object({
  pairs: z.number().int().min(1).max(50),
  mistakes: z.number().int().min(0).max(500),
  seconds: z.number().min(0).max(3600),
});

/** Speed match is played in the browser; the server records the round. */
export async function finishSpeedMatch(input: { pairs: number; mistakes: number; seconds: number }) {
  const user = await userFor("speed-match");
  const parsed = SpeedSchema.safeParse(input);
  if (!user || !parsed.success) return { ok: false as const };
  const { pairs, mistakes } = parsed.data;
  const score = Math.round((100 * pairs) / (pairs + mistakes));
  const attempt = await withUser(user.id, (tx) =>
    recordAttempt(tx, user.id, { drillType: "speed-match", itemKey: "game:speed-match", score }),
  );
  revalidatePath("/", "layout");
  return { ok: true as const, score, xp: attempt.xp };
}
