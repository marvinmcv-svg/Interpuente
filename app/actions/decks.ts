"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { withUser } from "@/db";
import { deckTerms, decks } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export type AddToDeckResult =
  | { ok: true; status: "added" | "already"; deckName: string }
  | { ok: false };

const AddSchema = z.object({ termId: z.string().uuid(), deckId: z.string().uuid() });

/** Reusable "Add to deck" (glossary, drill results, live captions). RLS checks ownership. */
export async function addTermToDeck(input: { termId: string; deckId: string }): Promise<AddToDeckResult> {
  const user = await requireUser();
  const parsed = AddSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { termId, deckId } = parsed.data;
  try {
    return await withUser(user.id, async (tx) => {
      const [deck] = await tx.select({ name: decks.name }).from(decks).where(eq(decks.id, deckId));
      if (!deck) return { ok: false } as const;
      const inserted = await tx
        .insert(deckTerms)
        .values({ deckId, termId })
        .onConflictDoNothing()
        .returning({ termId: deckTerms.termId });
      revalidatePath("/decks");
      return { ok: true, status: inserted.length ? "added" : "already", deckName: deck.name } as const;
    });
  } catch (err) {
    console.error("addTermToDeck failed", err);
    return { ok: false };
  }
}

export async function removeTermFromDeck(formData: FormData) {
  const user = await requireUser();
  const parsed = AddSchema.safeParse({ termId: formData.get("termId"), deckId: formData.get("deckId") });
  if (!parsed.success) return;
  await withUser(user.id, (tx) =>
    tx
      .delete(deckTerms)
      .where(and(eq(deckTerms.deckId, parsed.data.deckId), eq(deckTerms.termId, parsed.data.termId))),
  );
  revalidatePath(`/decks/${parsed.data.deckId}`);
}

const NameSchema = z.string().trim().min(1).max(80);

export async function createDeck(formData: FormData) {
  const user = await requireUser();
  const name = NameSchema.safeParse(formData.get("name"));
  if (!name.success) return;
  await withUser(user.id, (tx) => tx.insert(decks).values({ name: name.data, ownerId: user.id, kind: "custom" }));
  revalidatePath("/decks");
}
