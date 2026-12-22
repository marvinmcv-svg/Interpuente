import "server-only";
import { and, asc, eq, lte } from "drizzle-orm";
import { FALSE_FRIEND_ITEMS } from "@/content/drills";
import type { Tx } from "@/db";
import { scenarios, terms } from "@/db/schema";
import { ethicsQuestions } from "@/lib/drills/ethics";

/**
 * Level checkpoints (pass mark 80%):
 *   1 Foundations   – quiz: ethics situations + basic anatomy terms
 *   2 Terminology   – quiz: terms, abbreviations and false cognates
 *   3 Sight translation – drill set: sight-translate the listed forms
 *   4 Consecutive   – drill set: interpret every line of a dialogue
 *   5 Exam readiness – the full mocks in NBCMI prep (/exam)
 */
export type QuizQuestion =
  | { kind: "term"; id: string; prompt: string; promptLang: "en" | "es"; options: { value: string; label: string }[] }
  | { kind: "abbr"; id: string; prompt: string; options: { value: string; label: string }[] }
  | { kind: "ethics"; id: string; situation: { en: string; es: string }; options: { value: string; label: { en: string; es: string } }[] }
  | { kind: "false-friend"; id: string; sentence: string; options: { value: string; label: string }[] };

export type Checkpoint =
  | { level: number; type: "quiz"; questions: QuizQuestion[] }
  | { level: 3; type: "sight"; scenarioIds: string[] }
  | { level: 4; type: "dialogue"; scenarioId: string; lineCount: number }
  | { level: 5; type: "mock" };

export const QUIZ_MIN_QUESTIONS = 5;

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

async function termQuestions(tx: Tx, level: number, n: number): Promise<QuizQuestion[]> {
  const pool = await tx
    .select()
    .from(terms)
    .where(and(eq(terms.status, "published"), eq(terms.level, level)))
    .orderBy(asc(terms.english));
  const picked = shuffled(pool).slice(0, n);
  return picked.map((t, i) => {
    const distractors = shuffled(pool.filter((o) => o.id !== t.id && o.isAbbreviation === t.isAbbreviation)).slice(0, 3);
    const opts = shuffled([t, ...distractors]);
    if (t.isAbbreviation) {
      return {
        kind: "abbr" as const,
        id: t.id,
        prompt: t.english,
        options: opts.map((o) => ({ value: o.id, label: o.variants?.expansion_en ?? o.definition ?? o.spanish })),
      };
    }
    const toSpanish = i % 2 === 0;
    return {
      kind: "term" as const,
      id: t.id,
      prompt: toSpanish ? t.english : t.spanish,
      promptLang: toSpanish ? ("en" as const) : ("es" as const),
      options: opts.map((o) => ({ value: o.id, label: toSpanish ? o.spanish : o.english })),
    };
  });
}

export async function buildCheckpoint(tx: Tx, level: number): Promise<Checkpoint | null> {
  if (level === 1) {
    const ethics = (await ethicsQuestions(tx, 1)).slice(0, 5).map<QuizQuestion>((q) => ({
      kind: "ethics",
      id: q.id,
      situation: q.situation,
      options: q.options.map((o) => ({ value: String(o.index), label: o.text })),
    }));
    const termsQ = await termQuestions(tx, 1, 10 - ethics.length);
    return { level, type: "quiz", questions: shuffled([...ethics, ...termsQ]) };
  }
  if (level === 2) {
    const ff = shuffled(FALSE_FRIEND_ITEMS).slice(0, 4).map<QuizQuestion>((f) => ({
      kind: "false-friend",
      id: f.id,
      sentence: f.sentence,
      options: f.options.map((label, i) => ({ value: String(i), label })),
    }));
    const termsQ = await termQuestions(tx, 2, 10 - ff.length);
    return { level, type: "quiz", questions: shuffled([...ff, ...termsQ]) };
  }
  if (level === 3) {
    const rows = await tx
      .select({ id: scenarios.id })
      .from(scenarios)
      .where(and(eq(scenarios.type, "sight_translation"), eq(scenarios.status, "published"), lte(scenarios.level, 3)))
      .orderBy(asc(scenarios.title))
      .limit(2);
    return rows.length ? { level: 3, type: "sight", scenarioIds: rows.map((r) => r.id) } : null;
  }
  if (level === 4) {
    const [row] = await tx
      .select({ id: scenarios.id, lines: scenarios.lines })
      .from(scenarios)
      .where(and(eq(scenarios.type, "dialogue"), eq(scenarios.status, "published"), lte(scenarios.level, 4)))
      .orderBy(asc(scenarios.title))
      .limit(1);
    return row ? { level: 4, type: "dialogue", scenarioId: row.id, lineCount: row.lines.length } : null;
  }
  if (level === 5) return { level: 5, type: "mock" };
  return null;
}
