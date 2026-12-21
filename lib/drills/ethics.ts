import "server-only";
import { and, asc, eq } from "drizzle-orm";
import type { Tx } from "@/db";
import { scenarios, type ScenarioLine } from "@/db/schema";

export type EthicsQuestion = {
  id: string;
  title: string;
  situation: { en: string; es: string };
  /** Options in a stable shuffled order; `index` is the scenario line index. */
  options: { index: number; text: { en: string; es: string } }[];
};

const bi = (l: ScenarioLine) => ({ en: l.text, es: l.reference_translation });

/** Deterministic shuffle so the right answer is not always first. */
function shuffle<T>(items: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function toQuestion(s: { id: string; title: string; lines: ScenarioLine[] }): EthicsQuestion | null {
  const situation = s.lines.find((l) => l.speaker === "Situation");
  const options = s.lines
    .map((l, index) => ({ l, index }))
    .filter(({ l }) => l.speaker === "Best action" || l.speaker === "Other action")
    .map(({ l, index }) => ({ index, text: bi(l) }));
  if (!situation || options.length < 2) return null;
  return { id: s.id, title: s.title, situation: bi(situation), options: shuffle(options, s.id) };
}

export async function ethicsQuestions(tx: Tx, maxLevel = 5): Promise<EthicsQuestion[]> {
  const rows = await tx
    .select({ id: scenarios.id, title: scenarios.title, lines: scenarios.lines, level: scenarios.level })
    .from(scenarios)
    .where(and(eq(scenarios.type, "ethics"), eq(scenarios.status, "published")))
    .orderBy(asc(scenarios.title));
  return rows.filter((r) => r.level <= maxLevel).map(toQuestion).filter((q): q is EthicsQuestion => !!q);
}

/** Checks an answer: returns whether the chosen line is the best action, plus feedback. */
export async function checkEthics(tx: Tx, scenarioId: string, choice: number) {
  const [row] = await tx
    .select({ lines: scenarios.lines })
    .from(scenarios)
    .where(and(eq(scenarios.id, scenarioId), eq(scenarios.type, "ethics"), eq(scenarios.status, "published")));
  if (!row) return null;
  const best = row.lines.findIndex((l) => l.speaker === "Best action");
  const explanation = row.lines.find((l) => l.speaker === "Explanation");
  return {
    correct: choice === best,
    bestIndex: best,
    explanation: explanation ? bi(explanation) : null,
  };
}
