import "server-only";
import { asc, eq } from "drizzle-orm";
import type { Tx } from "@/db";
import { terms } from "@/db/schema";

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
