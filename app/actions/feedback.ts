"use server";

import { and, count, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { withUser } from "@/db";
import { feedback } from "@/db/schema";
import { requireAdmin, requireUser } from "@/lib/auth";

export type FeedbackResult = { ok: true } | { ok: false; error: "invalid" | "too_many" };

const FeedbackSchema = z.object({
  kind: z.enum(["bug", "idea", "content", "other"]),
  message: z.string().trim().min(1).max(4000),
  page: z.string().max(300).startsWith("/").nullable(),
});

/** Most messages one person can send in a day (keeps an accidental loop from flooding the inbox). */
const DAILY_LIMIT = 30;

export async function sendFeedback(input: { kind: string; message: string; page: string | null }): Promise<FeedbackResult> {
  const parsed = FeedbackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await requireUser();
  const userAgent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  return withUser(user.id, async (tx) => {
    const since = new Date(Date.now() - 24 * 3600 * 1000);
    const [sent] = await tx
      .select({ n: count() })
      .from(feedback)
      .where(and(eq(feedback.userId, user.id), gte(feedback.createdAt, since)));
    if (Number(sent?.n ?? 0) >= DAILY_LIMIT) return { ok: false as const, error: "too_many" as const };
    await tx.insert(feedback).values({ userId: user.id, ...parsed.data, userAgent });
    revalidatePath("/admin");
    return { ok: true as const };
  });
}

export async function setFeedbackResolved(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().uuid().parse(formData.get("id"));
  const resolved = formData.get("resolved") === "true";
  await withUser(admin.id, (tx) => tx.update(feedback).set({ resolved }).where(eq(feedback.id, id)));
  revalidatePath("/admin");
}
