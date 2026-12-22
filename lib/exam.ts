import "server-only";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import type { Tx } from "@/db";
import { examAttempts, examItems, scenarios, type DomainResult, type ExamAttempt, type OralUnit } from "@/db/schema";
import {
  EXAM_DOMAINS,
  ORAL_SIZES,
  WRITTEN_MINUTES,
  WRITTEN_QUESTIONS,
  type ExamDomain,
  type OralVariant,
} from "@/lib/exam-rules";

export * from "@/lib/exam-rules";

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** How many questions of each domain a 51-question mock draws (61% / 15% / 24%). */
export function domainQuota(total = WRITTEN_QUESTIONS): Record<ExamDomain, number> {
  const ethics = Math.round(total * 0.15);
  const roles = Math.round(total * 0.24);
  return { medical_knowledge: total - ethics - roles, ethics, roles_culture_legislation: roles };
}

/**
 * Draws a written mock by domain weight from the published bank. When a domain
 * runs short, the gap is filled from the other domains so the mock keeps its
 * length if the bank as a whole is big enough.
 */
export async function drawWrittenItems(tx: Tx): Promise<string[]> {
  const pool = await tx
    .select({ id: examItems.id, domain: examItems.domain })
    .from(examItems)
    .where(eq(examItems.status, "published"));
  const quota = domainQuota();
  const picked: string[] = [];
  const leftovers: string[] = [];
  for (const d of EXAM_DOMAINS) {
    const ids = shuffled(pool.filter((p) => p.domain === d).map((p) => p.id));
    picked.push(...ids.slice(0, quota[d]));
    leftovers.push(...ids.slice(quota[d]));
  }
  const missing = WRITTEN_QUESTIONS - picked.length;
  if (missing > 0) picked.push(...shuffled(leftovers).slice(0, missing));
  return shuffled(picked);
}

export function writtenDeadline(a: Pick<ExamAttempt, "startedAt">): Date {
  return new Date(a.startedAt.getTime() + WRITTEN_MINUTES * 60_000);
}

/** Questions as sent to the browser: no answers or explanations. */
export async function writtenQuestions(tx: Tx, ids: string[]) {
  if (!ids.length) return [];
  const rows = await tx
    .select({ id: examItems.id, question: examItems.question, options: examItems.options })
    .from(examItems)
    .where(inArray(examItems.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((r) => !!r);
}

/** Full items, for grading and the results review. */
export async function writtenItems(tx: Tx, ids: string[]) {
  if (!ids.length) return [];
  const rows = await tx.select().from(examItems).where(inArray(examItems.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((r) => !!r);
}

/**
 * Draws an oral mock: mini-scenarios for consecutive interpreting and sight
 * translations (English into Spanish). Level 5 scenarios (written for the
 * mock) come first, then other published scenarios fill any gap.
 */
export async function drawOralUnits(tx: Tx, variant: OralVariant): Promise<OralUnit[]> {
  const size = ORAL_SIZES[variant];
  const rows = await tx
    .select({ id: scenarios.id, title: scenarios.title, type: scenarios.type, level: scenarios.level, lines: scenarios.lines })
    .from(scenarios)
    .where(and(eq(scenarios.status, "published"), inArray(scenarios.type, ["dialogue", "sight_translation"])))
    .orderBy(asc(scenarios.title));
  const pick = (type: "dialogue" | "sight_translation", n: number) => {
    const ofType = rows.filter((r) => r.type === type && r.lines.length > 0);
    const first = shuffled(ofType.filter((r) => r.level >= 5));
    const rest = shuffled(ofType.filter((r) => r.level < 5));
    return [...first, ...rest].slice(0, n);
  };
  const dialogues = pick("dialogue", size.consecutive).map<OralUnit>((r) => ({
    kind: "consecutive",
    scenarioId: r.id,
    title: r.title,
    items: r.lines.map((_, i) => `scenario:${r.id}:${i}`),
  }));
  const sights = pick("sight_translation", size.sight)
    .filter((r) => r.lines[0]?.language === "en")
    .map<OralUnit>((r) => ({ kind: "sight", scenarioId: r.id, title: r.title, items: [`scenario:${r.id}:all`] }));
  return [...dialogues, ...sights];
}

export type MockPoint = { id: string; at: string; score: number; passed: boolean };

export type Readiness = {
  written: MockPoint[];
  oral: MockPoint[];
  writtenReady: boolean;
  oralReady: boolean;
  /** Weakest first: percentage per written domain and oral section, over recent full mocks. */
  domains: { key: string; type: "written" | "oral"; percent: number; mocks: number }[];
  shortRuns: number;
};

/** Ready = the two most recent finished full mocks of that type both passed. */
function twoPassesInARow(points: MockPoint[]) {
  const last = points.slice(-2);
  return last.length === 2 && last.every((p) => p.passed);
}

const RECENT = 5;

export async function readiness(tx: Tx, userId: string): Promise<Readiness> {
  const rows = await tx
    .select()
    .from(examAttempts)
    .where(and(eq(examAttempts.userId, userId), isNotNull(examAttempts.finishedAt)))
    .orderBy(asc(examAttempts.finishedAt));
  const full = rows.filter((r) => r.variant === "full" && r.score !== null);
  const points = (type: "written" | "oral") =>
    full
      .filter((r) => r.type === type)
      .map((r) => ({ id: r.id, at: r.finishedAt!.toISOString(), score: Math.round(r.score!), passed: !!r.passed }));
  const written = points("written");
  const oral = points("oral");

  const domainTotals = new Map<string, { type: "written" | "oral"; sum: number; total: number; mocks: number }>();
  for (const type of ["written", "oral"] as const) {
    for (const r of full.filter((x) => x.type === type).slice(-RECENT)) {
      for (const [key, d] of Object.entries(r.resultsByDomain as Record<string, DomainResult>)) {
        const cur = domainTotals.get(key) ?? { type, sum: 0, total: 0, mocks: 0 };
        if (type === "written") {
          cur.sum += d.correct;
          cur.total += d.total;
        } else {
          cur.sum += d.score ?? 0;
          cur.total += 100;
        }
        cur.mocks += 1;
        domainTotals.set(key, cur);
      }
    }
  }
  const domains = [...domainTotals.entries()]
    .filter(([, v]) => v.total > 0)
    .map(([key, v]) => ({ key, type: v.type, percent: Math.round((100 * v.sum) / v.total), mocks: v.mocks }))
    .sort((a, b) => a.percent - b.percent);

  return {
    written,
    oral,
    writtenReady: twoPassesInARow(written),
    oralReady: twoPassesInARow(oral),
    domains,
    shortRuns: rows.filter((r) => r.variant === "short").length,
  };
}

export async function recentExamAttempts(tx: Tx, userId: string, limit = 10) {
  return tx
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.userId, userId))
    .orderBy(desc(examAttempts.startedAt))
    .limit(limit);
}
