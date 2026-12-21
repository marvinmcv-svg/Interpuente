import "server-only";
import { assertWithinCap, recordUsage } from "./usage";

/**
 * Runs one AI job for a user. Paid jobs (real providers) are blocked once the
 * user's monthly cap is reached and their estimated cost is recorded; mock
 * providers cost nothing and skip the cap.
 */
export async function runAiJob<T>(
  userId: string,
  job: string,
  paid: boolean,
  fn: () => Promise<{ value: T; costUsd: number }>,
): Promise<T> {
  if (!paid) return (await fn()).value;
  await assertWithinCap(userId);
  const { value, costUsd } = await fn();
  await recordUsage(userId, job, costUsd);
  return value;
}
