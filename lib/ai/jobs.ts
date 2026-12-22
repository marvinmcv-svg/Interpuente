import "server-only";
import { assertWithinCap, recordUsage } from "./usage";

/**
 * Runs one AI job for a user. Once the user's monthly cap is reached, every AI
 * job is blocked with a friendly "limit reached" message until the next month.
 * Paid jobs (real providers) also need a cap to be configured and record their
 * estimated cost; mock providers cost nothing.
 */
export async function runAiJob<T>(
  userId: string,
  job: string,
  paid: boolean,
  fn: () => Promise<{ value: T; costUsd: number }>,
): Promise<T> {
  await assertWithinCap(userId, { requireCap: paid });
  if (!paid) return (await fn()).value;
  const { value, costUsd } = await fn();
  await recordUsage(userId, job, costUsd);
  return value;
}
