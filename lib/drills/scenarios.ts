import "server-only";
import { and, asc, eq, lte } from "drizzle-orm";
import type { Tx } from "@/db";
import { scenarios } from "@/db/schema";

/** Scenario as sent to the browser: no reference translations. */
export type ScenarioSummary = {
  id: string;
  title: string;
  level: number;
  setting: string | null;
  regionalVariant: string | null;
  lines: { speaker: string; language: "en" | "es"; text: string }[];
};

export async function listScenarios(
  tx: Tx,
  type: "dialogue" | "sight_translation",
  maxLevel: number,
): Promise<ScenarioSummary[]> {
  const rows = await tx
    .select()
    .from(scenarios)
    .where(and(eq(scenarios.type, type), eq(scenarios.status, "published"), lte(scenarios.level, maxLevel)))
    .orderBy(asc(scenarios.level), asc(scenarios.title));
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    level: r.level,
    setting: r.setting,
    regionalVariant: r.regionalVariant,
    lines: r.lines.map(({ speaker, language, text }) => ({ speaker, language, text })),
  }));
}
