import "server-only";
import { and, asc, count, eq, isNull, or } from "drizzle-orm";
import type { Tx } from "@/db";
import { deckTerms, decks, type Deck } from "@/db/schema";

/** The user's personal deck, created on first use. */
export async function getOrCreatePersonalDeck(tx: Tx, userId: string): Promise<Deck> {
  const [existing] = await tx
    .select()
    .from(decks)
    .where(and(eq(decks.ownerId, userId), eq(decks.isPersonal, true)))
    .limit(1);
  if (existing) return existing;
  const [created] = await tx
    .insert(decks)
    .values({ name: "My deck", ownerId: userId, isPersonal: true, kind: "personal" })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [again] = await tx
    .select()
    .from(decks)
    .where(and(eq(decks.ownerId, userId), eq(decks.isPersonal, true)))
    .limit(1);
  return again!;
}

export type DeckWithCount = Deck & { termCount: number };

/** Decks visible to the user (shared + own), with term counts. RLS filters. */
export async function listVisibleDecks(tx: Tx, userId: string): Promise<DeckWithCount[]> {
  await getOrCreatePersonalDeck(tx, userId);
  const rows = await tx
    .select({ deck: decks, termCount: count(deckTerms.termId) })
    .from(decks)
    .leftJoin(deckTerms, eq(deckTerms.deckId, decks.id))
    .where(or(isNull(decks.ownerId), eq(decks.ownerId, userId)))
    .groupBy(decks.id)
    .orderBy(asc(decks.level), asc(decks.name));
  return rows.map((r) => ({ ...r.deck, termCount: Number(r.termCount) }));
}

/** Decks the user can add terms to: their own, plus shared ones for admins. */
export function writableDecks(all: DeckWithCount[], userId: string, isAdmin: boolean) {
  return all
    .filter((d) => d.ownerId === userId || (isAdmin && d.ownerId === null))
    .sort((a, b) => Number(b.isPersonal) - Number(a.isPersonal));
}
