"use server";

import { z } from "zod";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { applyReview } from "@/lib/flashcards";
import { isGrade } from "@/lib/srs";

const ReviewSchema = z.object({
  termId: z.string().uuid(),
  direction: z.enum(["en_es", "es_en", "audio", "abbr"]),
  rating: z.number().int().refine(isGrade),
});

export async function submitReview(input: { termId: string; direction: string; rating: number }) {
  const user = await requireUser();
  const parsed = ReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const { termId, direction, rating } = parsed.data;
  if (!isGrade(rating)) return { ok: false as const };
  try {
    await withUser(user.id, (tx) => applyReview(tx, user.id, termId, direction, rating));
    return { ok: true as const };
  } catch (err) {
    console.error("submitReview failed", err);
    return { ok: false as const };
  }
}
