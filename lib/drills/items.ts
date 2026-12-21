import "server-only";
import { and, eq } from "drizzle-orm";
import { DOSE_ITEMS, GROWING_SEGMENTS, MEMORY_SPAN, type Lang } from "@/content/drills";
import type { Tx } from "@/db";
import { scenarios, terms } from "@/db/schema";

/**
 * Practice items are addressed by a key, so the server (never the browser)
 * decides what the source and reference texts are:
 *
 *   scenario:<id>:<line>     one line of a dialogue or sight translation
 *   scenario:<id>:all        a whole sight-translation form
 *   term:<id>:<en|es>        a glossary term (audio flashcards)
 *   example:<id>:<en|es>     a glossary example sentence (shadowing)
 *   content:<set>:<item>     original content in content/drills.ts
 */
export type PracticeItem = {
  key: string;
  source: string;
  sourceLang: Lang;
  reference: string;
  targetLang: Lang;
  scenarioId: string | null;
};

const other = (l: Lang): Lang => (l === "en" ? "es" : "en");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CONTENT_SETS = {
  "memory-span": MEMORY_SPAN,
  growing: GROWING_SEGMENTS,
  dose: DOSE_ITEMS.map((d) => ({ id: d.id, language: d.language, text: d.text, reference: d.text })),
} as const;

export function contentKey(set: keyof typeof CONTENT_SETS, id: string) {
  return `content:${set}:${id}`;
}

/** Resolves a key to its texts. RLS hides unpublished scenarios and terms from learners. */
export async function resolveItem(tx: Tx, key: string): Promise<PracticeItem | null> {
  const [kind, a, b] = key.split(":");
  if (!kind || !a || b === undefined) return null;

  if (kind === "content") {
    const set = CONTENT_SETS[a as keyof typeof CONTENT_SETS];
    const item = set?.find((i) => i.id === b);
    if (!item) return null;
    return {
      key,
      source: item.text,
      sourceLang: item.language,
      reference: item.reference,
      targetLang: a === "dose" ? item.language : other(item.language),
      scenarioId: null,
    };
  }

  if (!UUID.test(a)) return null;

  if (kind === "scenario") {
    const [row] = await tx
      .select({ id: scenarios.id, lines: scenarios.lines, type: scenarios.type })
      .from(scenarios)
      .where(and(eq(scenarios.id, a), eq(scenarios.status, "published")));
    if (!row || row.type === "ethics" || row.lines.length === 0) return null;
    if (b === "all") {
      const lang = row.lines[0]!.language;
      return {
        key,
        source: row.lines.map((l) => l.text).join("\n"),
        sourceLang: lang,
        reference: row.lines.map((l) => l.reference_translation).join("\n"),
        targetLang: other(lang),
        scenarioId: row.id,
      };
    }
    const line = row.lines[Number(b)];
    if (!line || !/^\d+$/.test(b)) return null;
    return {
      key,
      source: line.text,
      sourceLang: line.language,
      reference: line.reference_translation,
      targetLang: other(line.language),
      scenarioId: row.id,
    };
  }

  if (kind === "term" || kind === "example") {
    if (b !== "en" && b !== "es") return null;
    const [t] = await tx
      .select()
      .from(terms)
      .where(and(eq(terms.id, a), eq(terms.status, "published")));
    if (!t) return null;
    if (kind === "term") {
      return {
        key,
        source: b === "en" ? t.english : t.spanish,
        sourceLang: b,
        reference: b === "en" ? t.spanish : t.english,
        targetLang: other(b),
        scenarioId: null,
      };
    }
    const source = b === "en" ? t.exampleEn : t.exampleEs;
    const reference = b === "en" ? t.exampleEs : t.exampleEn;
    if (!source || !reference) return null;
    return { key, source, sourceLang: b, reference, targetLang: other(b), scenarioId: null };
  }

  return null;
}
