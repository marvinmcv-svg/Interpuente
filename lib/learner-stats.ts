import "server-only";
import { cache } from "react";
import { withUser } from "@/db";
import { aiQuotaFrom, spentSinceMonthStart, type AiQuota } from "@/lib/ai/usage";
import { countDue } from "@/lib/flashcards";
import { streakDays, totalXp } from "@/lib/progress";

export type LearnerStats = {
  due: number;
  streak: { days: number; today: boolean };
  xp: number;
  quota: AiQuota;
};

/** Header numbers. Cached per request, so the layout and the page share one round of queries. */
export const learnerStats = cache(
  (userId: string, timeZone: string): Promise<LearnerStats> =>
    withUser(userId, async (tx) => ({
      due: await countDue(tx, userId),
      streak: await streakDays(tx, userId, timeZone),
      xp: await totalXp(tx, userId),
      quota: aiQuotaFrom(await spentSinceMonthStart(tx, userId)),
    })),
);
