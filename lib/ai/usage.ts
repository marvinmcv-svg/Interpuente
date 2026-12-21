import "server-only";
import { and, eq, gte, sum } from "drizzle-orm";
import { withUser } from "@/db";
import { aiUsage } from "@/db/schema";

export class AiCapReachedError extends Error {
  constructor() {
    super("ai_cap_reached");
    this.name = "AiCapReachedError";
  }
}
export class AiNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiNotConfiguredError";
  }
}

/** Monthly per-user cap in USD. TODO(marvin): choose the value (AI_MONTHLY_CAP_USD). */
export function monthlyCapUsd(): number | null {
  const raw = process.env.AI_MONTHLY_CAP_USD;
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function startOfMonthUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function spentThisMonthUsd(userId: string): Promise<number> {
  const [row] = await withUser(userId, (tx) =>
    tx
      .select({ total: sum(aiUsage.costUsd) })
      .from(aiUsage)
      .where(and(eq(aiUsage.userId, userId), gte(aiUsage.createdAt, startOfMonthUtc()))),
  );
  return Number(row?.total ?? 0);
}

/** Throws if the user may not make another paid AI call this month. */
export async function assertWithinCap(userId: string): Promise<void> {
  const cap = monthlyCapUsd();
  if (cap === null) {
    throw new AiNotConfiguredError("AI_MONTHLY_CAP_USD is not set");
  }
  if ((await spentThisMonthUsd(userId)) >= cap) throw new AiCapReachedError();
}

export async function recordUsage(userId: string, job: string, costUsd: number) {
  await withUser(userId, (tx) => tx.insert(aiUsage).values({ userId, job, costUsd }));
}

export { startOfMonthUtc };
