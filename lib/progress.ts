import "server-only";
import { and, count, desc, eq, gte, sql, sum } from "drizzle-orm";
import type { Tx } from "@/db";
import {
  attempts,
  cardReviews,
  deckTerms,
  levelProgress,
  profiles,
  type DrillError,
  type Profile,
} from "@/db/schema";
import { getOrCreatePersonalDeck } from "@/lib/decks";
import { DRILLS, isDrillUnlocked, MAX_LEVEL, xpFor, type DrillDef } from "@/lib/drills/catalog";
import { looseNormalize } from "@/lib/drills/text";
import { publishedTerms } from "@/lib/glossary";

/** Highest unlocked level. Admins can open everything. */
export function unlockedLevel(profile: Profile): number {
  return profile.role === "admin" ? MAX_LEVEL : profile.currentLevel;
}

export function safeTimeZone(tz: string | null | undefined): string {
  if (!tz) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export type NewAttempt = {
  drillType: string;
  itemKey?: string | null;
  scenarioId?: string | null;
  sourceText?: string | null;
  referenceText?: string | null;
  sourceLang?: string | null;
  targetLang?: string | null;
  recordingPath?: string | null;
  transcript?: string | null;
  errors?: DrillError[];
  score: number | null;
};

/** Saves one attempt and its XP. */
export async function recordAttempt(tx: Tx, userId: string, a: NewAttempt) {
  const xp = xpFor(a.score);
  const [row] = await tx
    .insert(attempts)
    .values({ userId, ...a, errors: a.errors ?? [], xp })
    .returning({ id: attempts.id, xp: attempts.xp });
  return row!;
}

/** XP: drill attempts plus one point per flashcard review. */
export async function totalXp(tx: Tx, userId: string): Promise<number> {
  const [[a], [r]] = await Promise.all([
    tx.select({ xp: sum(attempts.xp) }).from(attempts).where(eq(attempts.userId, userId)),
    tx.select({ n: count() }).from(cardReviews).where(eq(cardReviews.userId, userId)),
  ]);
  return Number(a?.xp ?? 0) + Number(r?.n ?? 0);
}

/**
 * Daily streak: consecutive days, in the learner's time zone, with at least one
 * drill attempt or flashcard review. Today counts once practised; until then a
 * streak that reached yesterday is still alive.
 */
export async function streakDays(tx: Tx, userId: string, timeZone: string): Promise<{ days: number; today: boolean }> {
  const tz = safeTimeZone(timeZone);
  const rows = await tx.execute<{ d: string }>(sql`
    select distinct to_char((ts at time zone ${tz})::date, 'YYYY-MM-DD') as d from (
      select created_at as ts from public.attempts where user_id = ${userId} and created_at > now() - interval '400 days'
      union all
      select reviewed_at as ts from public.card_reviews where user_id = ${userId} and reviewed_at > now() - interval '400 days'
    ) x order by d desc`);
  const days = new Set(rows.map((r) => r.d));
  const fmt = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d); // YYYY-MM-DD
  const now = new Date();
  const today = fmt(now);
  const practisedToday = days.has(today);
  let n = 0;
  // Walk back day by day from today (or yesterday).
  const cursor = new Date(now);
  if (!practisedToday) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (days.has(fmt(cursor))) {
    n++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return { days: n, today: practisedToday };
}

export type WeeklySummary = {
  attempts: number;
  xp: number;
  averageScore: number | null;
  errorTypes: { type: DrillError["type"]; count: number }[];
};

/** The last seven days: activity and the most common error types. */
export async function weeklySummary(tx: Tx, userId: string): Promise<WeeklySummary> {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const [totals] = await tx
    .select({ n: count(), xp: sum(attempts.xp), avg: sql<number | null>`avg(${attempts.score})` })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), gte(attempts.createdAt, since)));
  const reviews = await tx
    .select({ n: count() })
    .from(cardReviews)
    .where(and(eq(cardReviews.userId, userId), gte(cardReviews.reviewedAt, since)));
  const types = await tx.execute<{ type: DrillError["type"]; n: number }>(sql`
    select e->>'type' as type, count(*)::int as n
    from public.attempts a, jsonb_array_elements(a.errors) e
    where a.user_id = ${userId} and a.created_at >= ${since.toISOString()}
    group by 1 order by 2 desc`);
  return {
    attempts: Number(totals?.n ?? 0),
    xp: Number(totals?.xp ?? 0) + Number(reviews[0]?.n ?? 0),
    averageScore: totals?.avg == null ? null : Math.round(Number(totals.avg)),
    errorTypes: types.map((t) => ({ type: t.type, count: Number(t.n) })),
  };
}

/** One drill to suggest on the home screen: unlocked, at or near the current level, least practised this week. */
export async function suggestedDrill(tx: Tx, userId: string, level: number): Promise<DrillDef> {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const rows = await tx
    .select({ drill: attempts.drillType, n: count() })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), gte(attempts.createdAt, since)))
    .groupBy(attempts.drillType);
  const done = new Map(rows.map((r) => [r.drill, Number(r.n)]));
  const candidates = DRILLS.filter((d) => isDrillUnlocked(d, level) && d.levels[1] >= Math.min(level, MAX_LEVEL));
  const pool = candidates.length ? candidates : DRILLS.filter((d) => isDrillUnlocked(d, level));
  return [...pool].sort((a, b) => (done.get(a.id) ?? 0) - (done.get(b.id) ?? 0) || b.levels[0] - a.levels[0])[0]!;
}

/**
 * Weak spots feed the flashcard queue: glossary terms that appear in the parts
 * of the source the learner missed or got wrong go into their personal deck.
 */
export async function feedWeakSpots(tx: Tx, userId: string, errors: DrillError[], max = 3) {
  const spans = errors
    .filter((e) => e.type !== "addition" && e.source_span.trim())
    .map((e) => ` ${looseNormalize(e.source_span)} `);
  if (!spans.length) return [];
  const all = await publishedTerms(tx);
  const hits = all.filter((t) =>
    [t.english, t.spanish].some((w) => {
      const n = looseNormalize(w);
      return n.length > 2 && spans.some((s) => s.includes(` ${n} `));
    }),
  );
  if (!hits.length) return [];
  const deck = await getOrCreatePersonalDeck(tx, userId);
  const picked = hits.slice(0, max);
  await tx
    .insert(deckTerms)
    .values(picked.map((t) => ({ deckId: deck.id, termId: t.id })))
    .onConflictDoNothing();
  return picked.map((t) => ({ id: t.id, english: t.english, spanish: t.spanish }));
}

/** Glossary terms mentioned in a text (for "Add to deck" on drill results). */
export async function termsInText(tx: Tx, text: string, max = 6) {
  const hay = ` ${looseNormalize(text)} `;
  const all = await publishedTerms(tx);
  return all
    .filter((t) => [t.english, t.spanish].some((w) => {
      const n = looseNormalize(w);
      return n.length > 2 && hay.includes(` ${n} `);
    }))
    .slice(0, max)
    .map((t) => ({ id: t.id, english: t.english, spanish: t.spanish }));
}

/** Records a passed checkpoint for `level` and unlocks the next level. */
export async function passCheckpoint(tx: Tx, userId: string, level: number, score: number) {
  const next = Math.min(MAX_LEVEL, level + 1);
  await tx
    .insert(levelProgress)
    .values({ userId, level: next, checkpointScore: score })
    .onConflictDoUpdate({
      target: [levelProgress.userId, levelProgress.level],
      set: { checkpointScore: sql`greatest(${levelProgress.checkpointScore}, ${score})` },
    });
  await tx
    .update(profiles)
    .set({ currentLevel: sql`greatest(${profiles.currentLevel}, ${next})` })
    .where(eq(profiles.id, userId));
  return next;
}

export async function recentAttempts(tx: Tx, userId: string, limit = 10) {
  return tx
    .select()
    .from(attempts)
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attempts.createdAt))
    .limit(limit);
}
