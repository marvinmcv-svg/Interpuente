"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { withUser } from "@/db";
import { notePads, profiles, symbols } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { PadSchema, StrokeSchema, type PadInput } from "@/lib/notes/pad-schema";
import { safeTimeZone } from "@/lib/progress";
import { cardToRow, isGrade, rowToCard, schedule } from "@/lib/srs";

/** Saves a note pad (free practice or exam mode). Returns its id for the notebook. */
export async function savePad(input: PadInput & { attemptId?: string | null }) {
  const user = await requireUser();
  const parsed = PadSchema.safeParse(input);
  const attemptId = z.string().uuid().nullable().optional().safeParse(input.attemptId);
  if (!parsed.success || !attemptId.success) return { ok: false as const };
  const [row] = await withUser(user.id, (tx) =>
    tx
      .insert(notePads)
      .values({ userId: user.id, ...parsed.data, attemptId: attemptId.data ?? null })
      .returning({ id: notePads.id }),
  );
  revalidatePath("/notes/notebook");
  return { ok: true as const, id: row!.id };
}

export async function deletePad(formData: FormData) {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await withUser(user.id, (tx) => tx.delete(notePads).where(eq(notePads.id, id.data)));
  revalidatePath("/notes/notebook");
  redirect("/notes/notebook");
}

const SymbolSchema = z.object({
  meaning: z.string().trim().min(1).max(80),
  example: z.string().trim().max(200).optional(),
  strokes: z.array(StrokeSchema).min(1).max(300),
});

/** Adds a symbol (drawn strokes, in a 1000-unit box) to the user's symbol bank. */
export async function createSymbol(input: { meaning: string; example?: string; strokes: unknown }) {
  const user = await requireUser();
  const parsed = SymbolSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const [row] = await withUser(user.id, (tx) =>
    tx
      .insert(symbols)
      .values({
        userId: user.id,
        meaning: parsed.data.meaning,
        example: parsed.data.example || null,
        strokes: parsed.data.strokes,
      })
      .returning({ id: symbols.id }),
  );
  revalidatePath("/notes/symbols");
  return { ok: true as const, id: row!.id };
}

export async function deleteSymbol(formData: FormData) {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await withUser(user.id, (tx) => tx.delete(symbols).where(eq(symbols.id, id.data)));
  revalidatePath("/notes/symbols");
}

/** Spaced repetition over the user's own symbols (same FSRS scheduler as flashcards). */
export async function reviewSymbol(input: { id: string; rating: number }) {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(input.id);
  if (!id.success || !isGrade(input.rating)) return { ok: false as const };
  const rating = input.rating;
  return withUser(user.id, async (tx) => {
    const [row] = await tx.select().from(symbols).where(and(eq(symbols.id, id.data), eq(symbols.userId, user.id)));
    if (!row) return { ok: false as const };
    const now = new Date();
    const card = row.reps === 0 && row.state === 0 ? rowToCard(undefined, now) : rowToCard({ ...row, termId: row.id, direction: "en_es" }, now);
    const next = schedule(card, rating, now);
    await tx.update(symbols).set(cardToRow(next)).where(eq(symbols.id, row.id));
    return { ok: true as const };
  });
}

/** Stores the browser's time zone so daily streaks follow the learner's own days. */
export async function setTimeZone(tz: string) {
  const user = await requireUser();
  const zone = safeTimeZone(tz);
  if (zone !== tz || zone === user.profile.timeZone) return;
  await withUser(user.id, (tx) => tx.update(profiles).set({ timeZone: zone }).where(eq(profiles.id, user.id)));
}
