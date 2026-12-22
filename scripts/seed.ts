/**
 * Seeds original starter content: 50 glossary terms (levels 1–2), shared decks,
 * scenarios (dialogues, sight translations, ethics, oral mock) and the written-mock bank. Safe to run more than once.
 *
 *   npm run db:seed
 *
 * Connects with DATABASE_URL as the database owner (bypasses RLS on purpose).
 */
import "dotenv/config";
import { and, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../db/schema";
import { seedExamItems, seedScenarios, seedTerms } from "../db/seed-data";

const { decks, deckTerms, examItems, scenarios, terms } = schema;

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });

  const termIds = new Map<string, string>();
  for (const t of seedTerms) {
    const values = {
      english: t.english,
      spanish: t.spanish,
      definition: t.definition,
      exampleEn: t.exampleEn,
      exampleEs: t.exampleEs,
      bodySystem: t.bodySystem,
      specialty: t.specialty,
      level: t.level,
      isFalseCognate: t.isFalseCognate ?? false,
      isAbbreviation: t.isAbbreviation ?? false,
      variants: t.variants ?? {},
      status: "published" as const,
    };
    const [row] = await db
      .insert(terms)
      .values(values)
      .onConflictDoUpdate({ target: [terms.english, terms.spanish], set: values })
      .returning({ id: terms.id });
    termIds.set(t.english, row!.id);
  }

  async function sharedDeck(name: string, kind: string, level: number | null, members: string[]) {
    let [deck] = await db
      .select()
      .from(decks)
      .where(and(eq(decks.name, name), isNull(decks.ownerId)));
    if (!deck) [deck] = await db.insert(decks).values({ name, kind, level }).returning();
    const ids = members.map((m) => termIds.get(m)).filter((x): x is string => !!x);
    if (ids.length) {
      await db
        .insert(deckTerms)
        .values(ids.map((termId) => ({ deckId: deck!.id, termId })))
        .onConflictDoNothing();
    }
  }

  const by = (f: (t: (typeof seedTerms)[number]) => boolean) => seedTerms.filter(f).map((t) => t.english);
  await sharedDeck("Level 1 · Body basics", "level", 1, by((t) => t.level === 1));
  await sharedDeck("Level 2 · Terminology", "level", 2, by((t) => t.level === 2));
  const systems: [string, string][] = [
    ["Cardiovascular", "cardiovascular"],
    ["Respiratory", "respiratory"],
    ["Digestive", "digestive"],
    ["Musculoskeletal", "musculoskeletal"],
    ["Nervous system", "nervous"],
  ];
  for (const [name, sys] of systems) await sharedDeck(name, "body_system", null, by((t) => t.bodySystem === sys));
  await sharedDeck("False cognates", "specialty", 2, by((t) => !!t.isFalseCognate));
  await sharedDeck("Abbreviations", "specialty", 2, by((t) => !!t.isAbbreviation));
  await sharedDeck("Pharmacy", "specialty", 2, by((t) => t.specialty === "pharmacy"));

  for (const s of seedScenarios) {
    const [existing] = await db.select({ id: scenarios.id }).from(scenarios).where(eq(scenarios.title, s.title));
    if (existing) {
      // Keep seeded scenarios in step with the seed file (ids stay the same).
      await db.update(scenarios).set({ ...s }).where(eq(scenarios.id, existing.id));
      continue;
    }
    await db.insert(scenarios).values({ ...s, status: "published" });
  }

  for (const q of seedExamItems) {
    const [existing] = await db.select({ id: examItems.id }).from(examItems).where(eq(examItems.question, q.question));
    if (existing) continue;
    await db.insert(examItems).values({ ...q, status: "published" });
  }

  console.log(
    `Seeded ${seedTerms.length} terms, ${seedScenarios.length} scenarios, ${seedExamItems.length} exam questions.`,
  );
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
