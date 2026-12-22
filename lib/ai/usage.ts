import "server-only";
import { and, eq, gte, sum } from "drizzle-orm";
import { withUser, type Tx } from "@/db";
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

export async function spentSinceMonthStart(tx: Tx, userId: string): Promise<number> {
  const [row] = await tx
    .select({ total: sum(aiUsage.costUsd) })
    .from(aiUsage)
    .where(and(eq(aiUsage.userId, userId), gte(aiUsage.createdAt, startOfMonthUtc())));
  return Number(row?.total ?? 0);
}

export function spentThisMonthUsd(userId: string): Promise<number> {
  return withUser(userId, (tx) => spentSinceMonthStart(tx, userId));
}

/**
 * Throws if the user may not make another AI call this month. Paid calls need a
 * configured cap (`requireCap`); without one, unpaid (mock) calls are allowed.
 */
export async function assertWithinCap(userId: string, opts: { requireCap?: boolean } = { requireCap: true }): Promise<void> {
  const cap = monthlyCapUsd();
  if (cap === null) {
    if (opts.requireCap) throw new AiNotConfiguredError("AI_MONTHLY_CAP_USD is not set");
    return;
  }
  if ((await spentThisMonthUsd(userId)) >= cap) throw new AiCapReachedError();
}

export type AiQuota = { spentUsd: number; capUsd: number | null; reached: boolean; resetsAt: Date };

/** This month's AI spend for the settings page and the "limit reached" banner. */
export function aiQuotaFrom(spentUsd: number): AiQuota {
  const capUsd = monthlyCapUsd();
  const now = new Date();
  return {
    spentUsd,
    capUsd,
    reached: capUsd !== null && spentUsd >= capUsd,
    resetsAt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
  };
}

export async function aiQuota(userId: string): Promise<AiQuota> {
  return aiQuotaFrom(await spentThisMonthUsd(userId));
}

export async function recordUsage(userId: string, job: string, costUsd: number) {
  await withUser(userId, (tx) => tx.insert(aiUsage).values({ userId, job, costUsd }));
}

export { startOfMonthUtc };
