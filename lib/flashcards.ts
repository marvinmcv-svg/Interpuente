import "server-only";
import { and, asc, eq, inArray, lte, sql } from "drizzle-orm";
import type { Tx } from "@/db";
import { cardReviews, cardStates, deckTerms, terms, type Term } from "@/db/schema";
import { getOrCreatePersonalDeck } from "./decks";
import { cardToRow, previewIntervals, rowToCard, schedule, type CardDirection } from "./srs";
import type { Grade } from "ts-fsrs";

/**
 * Card directions per term. "audio": hear the English term (text-to-speech),
 * say the Spanish translation aloud, then self-rate. Abbreviations get
 * "abbreviation → full term" instead, since an abbreviation is read, not heard.
 */
export function directionsFor(term: Pick<Term, "isAbbreviation">): CardDirection[] {
  return term.isAbbreviation ? ["en_es", "es_en", "abbr"] : ["en_es", "es_en", "audio"];
}

export type StudyCard = {
  termId: string;
  direction: CardDirection;
  isNew: boolean;
  /** Milliseconds from now until due, for each rating (Again, Hard, Good, Easy). */
  intervals: [number, number, number, number];
  term: Pick<
    Term,
    | "id"
    | "english"
    | "spanish"
    | "definition"
    | "exampleEn"
    | "exampleEs"
    | "variants"
    | "isFalseCognate"
    | "isAbbreviation"
  >;
};

const termCols = {
  id: terms.id,
  english: terms.english,
  spanish: terms.spanish,
  definition: terms.definition,
  exampleEn: terms.exampleEn,
  exampleEs: terms.exampleEs,
  variants: terms.variants,
  isFalseCognate: terms.isFalseCognate,
  isAbbreviation: terms.isAbbreviation,
};

/** Cards due now for the user (optionally limited to one deck). */
async function dueCards(tx: Tx, userId: string, deckId: string | null, limit: number) {
  const deckFilter = deckId
    ? inArray(
        cardStates.termId,
        tx.select({ id: deckTerms.termId }).from(deckTerms).where(eq(deckTerms.deckId, deckId)),
      )
    : undefined;
  return tx
    .select({ direction: cardStates.direction, state: cardStates, term: termCols })
    .from(cardStates)
    .innerJoin(terms, eq(terms.id, cardStates.termId))
    .where(
      and(
        eq(cardStates.userId, userId),
        lte(cardStates.due, new Date()),
        eq(terms.status, "published"),
        deckFilter,
      ),
    )
    .orderBy(asc(cardStates.due))
    .limit(limit);
}

/** New cards from a deck: terms with no card state yet in a given direction. */
async function newCards(tx: Tx, userId: string, deckId: string, limit: number) {
  const rows = await tx
    .select({ term: termCols })
    .from(deckTerms)
    .innerJoin(terms, eq(terms.id, deckTerms.termId))
    .where(and(eq(deckTerms.deckId, deckId), eq(terms.status, "published")))
    .orderBy(asc(deckTerms.addedAt));
  if (rows.length === 0) return [];
  const existing = await tx
    .select({ termId: cardStates.termId, direction: cardStates.direction })
    .from(cardStates)
    .where(
      and(
        eq(cardStates.userId, userId),
        inArray(
          cardStates.termId,
          rows.map((r) => r.term.id),
        ),
      ),
    );
  const seen = new Set(existing.map((e) => `${e.termId}:${e.direction}`));
  const out: { direction: CardDirection; term: StudyCard["term"] }[] = [];
  // Introduce one direction per term first (EN→ES), then the others.
  for (const pass of ["en_es", "es_en", "abbr", "audio"] as const) {
    for (const r of rows) {
      if (out.length >= limit) return out;
      if (!directionsFor(r.term).includes(pass)) continue;
      if (seen.has(`${r.term.id}:${pass}`)) continue;
      out.push({ direction: pass, term: r.term });
    }
  }
  return out;
}

export async function buildSession(
  tx: Tx,
  userId: string,
  opts: { deckId?: string | null; newLimit?: number; dueLimit?: number } = {},
): Promise<StudyCard[]> {
  const deckId = opts.deckId ?? (await getOrCreatePersonalDeck(tx, userId)).id;
  const due = await dueCards(tx, userId, opts.deckId ?? null, opts.dueLimit ?? 50);
  const fresh = await newCards(tx, userId, deckId, opts.newLimit ?? 10);
  const seen = new Set(due.map((d) => `${d.term.id}:${d.direction}`));
  const now = new Date();
  const intervals = (row: typeof cardStates.$inferSelect | undefined) => {
    const p = previewIntervals(rowToCard(row, now), now);
    return ([1, 2, 3, 4] as const).map((g) => p[g].getTime() - now.getTime()) as StudyCard["intervals"];
  };
  return [
    ...due.map((d) => ({
      termId: d.term.id,
      direction: d.direction,
      isNew: false,
      intervals: intervals(d.state),
      term: d.term,
    })),
    ...fresh
      .filter((f) => !seen.has(`${f.term.id}:${f.direction}`))
      .map((f) => ({ termId: f.term.id, direction: f.direction, isNew: true, intervals: intervals(undefined), term: f.term })),
  ];
}

export async function countDue(tx: Tx, userId: string): Promise<number> {
  const [row] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(cardStates)
    .innerJoin(terms, eq(terms.id, cardStates.termId))
    .where(
      and(
        eq(cardStates.userId, userId),
        lte(cardStates.due, new Date()),
        eq(terms.status, "published"),
      ),
    );
  return row?.n ?? 0;
}

/** Apply one review: update FSRS state and append to the review log. */
export async function applyReview(
  tx: Tx,
  userId: string,
  termId: string,
  direction: CardDirection,
  rating: Grade,
  now = new Date(),
) {
  const [row] = await tx
    .select()
    .from(cardStates)
    .where(
      and(
        eq(cardStates.userId, userId),
        eq(cardStates.termId, termId),
        eq(cardStates.direction, direction),
      ),
    )
    .limit(1);
  const next = cardToRow(schedule(rowToCard(row, now), rating, now));
  await tx
    .insert(cardStates)
    .values({ userId, termId, direction, ...next })
    .onConflictDoUpdate({
      target: [cardStates.userId, cardStates.termId, cardStates.direction],
      set: next,
    });
  await tx.insert(cardReviews).values({ userId, termId, direction, rating, reviewedAt: now });
  return next;
}
