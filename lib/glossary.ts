import "server-only";
import { asc, eq } from "drizzle-orm";
import type { Tx } from "@/db";
import { terms } from "@/db/schema";
import { looseNormalize } from "@/lib/drills/text";

export async function publishedTerms(tx: Tx) {
  return tx
    .select({
      id: terms.id,
      english: terms.english,
      spanish: terms.spanish,
      variants: terms.variants,
      definition: terms.definition,
      exampleEn: terms.exampleEn,
      exampleEs: terms.exampleEs,
      bodySystem: terms.bodySystem,
      specialty: terms.specialty,
      level: terms.level,
      isFalseCognate: terms.isFalseCognate,
      isAbbreviation: terms.isAbbreviation,
    })
    .from(terms)
    .where(eq(terms.status, "published"))
    .orderBy(asc(terms.english));
}

export type GlossaryTerm = Awaited<ReturnType<typeof publishedTerms>>[number];

export type GlossaryWord = { id: string; english: string; spanish: string; needles: string[] };

const wordsByTx = new WeakMap<Tx, Promise<GlossaryWord[]>>();

/**
 * Just the words of each published term, normalised for finding them in a text.
 * Loaded once per transaction: grading a mock looks up dozens of texts.
 */
export function glossaryWords(tx: Tx): Promise<GlossaryWord[]> {
  let words = wordsByTx.get(tx);
  if (!words) {
    words = tx
      .select({ id: terms.id, english: terms.english, spanish: terms.spanish })
      .from(terms)
      .where(eq(terms.status, "published"))
      .orderBy(asc(terms.english))
      .then((rows) =>
        rows.map((r) => ({
          ...r,
          needles: [r.english, r.spanish]
            .map(looseNormalize)
            .filter((n) => n.length > 2)
            .map((n) => ` ${n} `),
        })),
      );
    wordsByTx.set(tx, words);
  }
  return words;
}
