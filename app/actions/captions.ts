"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withUser } from "@/db";
import { liveSessions, terms } from "@/db/schema";
import { requireUser } from "@/lib/auth";

/** Opens a new live captions session. */
export async function startLiveSession() {
  const user = await requireUser();
  const [row] = await withUser(user.id, (tx) =>
    tx.insert(liveSessions).values({ userId: user.id }).returning({ id: liveSessions.id }),
  );
  revalidatePath("/captions/sessions");
  return { id: row!.id };
}

const Ids = z.object({ sessionId: z.string().uuid(), termId: z.string().uuid() });

/** Remembers that a term was saved to a deck from this session. */
export async function noteSavedTerm(input: { sessionId: string; termId: string }) {
  const user = await requireUser();
  const parsed = Ids.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const { sessionId, termId } = parsed.data;
  await withUser(user.id, async (tx) => {
    const [term] = await tx.select({ id: terms.id }).from(terms).where(eq(terms.id, termId));
    if (!term) return;
    await tx
      .update(liveSessions)
      .set({
        savedTermIds: sql`case when ${liveSessions.savedTermIds} ? ${termId} then ${liveSessions.savedTermIds}
          else ${liveSessions.savedTermIds} || ${JSON.stringify([termId])}::jsonb end`,
      })
      .where(and(eq(liveSessions.id, sessionId), eq(liveSessions.userId, user.id)));
  });
  return { ok: true as const };
}

/** Marks or unmarks a line as difficult (for review). */
export async function setLineDifficult(input: { sessionId: string; index: number; difficult: boolean }) {
  const user = await requireUser();
  const parsed = z
    .object({ sessionId: z.string().uuid(), index: z.number().int().min(0).max(1000), difficult: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const { sessionId, index, difficult } = parsed.data;
  const path = `{${index},difficult}`;
  const rows = await withUser(user.id, (tx) =>
    tx
      .update(liveSessions)
      .set({ lines: sql`jsonb_set(${liveSessions.lines}, ${path}::text[], ${JSON.stringify(difficult)}::jsonb, true)` })
      .where(
        and(
          eq(liveSessions.id, sessionId),
          eq(liveSessions.userId, user.id),
          sql`${index} < jsonb_array_length(${liveSessions.lines})`,
        ),
      )
      .returning({ id: liveSessions.id }),
  );
  revalidatePath(`/captions/sessions/${sessionId}`);
  return { ok: rows.length === 1 };
}

export async function deleteLiveSession(formData: FormData) {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await withUser(user.id, (tx) => tx.delete(liveSessions).where(and(eq(liveSessions.id, id.data), eq(liveSessions.userId, user.id))));
  revalidatePath("/captions/sessions");
  redirect("/captions/sessions");
}
