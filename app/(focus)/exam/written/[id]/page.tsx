import { and, eq, inArray } from "drizzle-orm";
import { CheckCircle2, PartyPopper, Trophy, XCircle, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DrillFrame } from "@/components/drills/drill-frame";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { examAttempts, terms, type DomainResult } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { EXAM_DOMAINS, WRITTEN_PASS, writtenDeadline, writtenItems, writtenQuestions } from "@/lib/exam";
import { cn } from "@/lib/utils";
import { WrittenRunner } from "./written-runner";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exam.written");
  return { title: t("title") };
}

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function WrittenMockPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const t = await getTranslations("exam");

  const data = await withUser(user.id, async (tx) => {
    const [row] = await tx
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.id, id), eq(examAttempts.userId, user.id), eq(examAttempts.type, "written")));
    if (!row || row.details?.kind !== "written") return null;
    if (!row.finishedAt) {
      return { row, questions: await writtenQuestions(tx, row.details.itemIds), items: null, added: [] };
    }
    const items = await writtenItems(tx, row.details.itemIds);
    const addedIds = row.details.addedTermIds ?? [];
    const added = addedIds.length
      ? await tx.select({ id: terms.id, english: terms.english, spanish: terms.spanish }).from(terms).where(inArray(terms.id, addedIds))
      : [];
    return { row, questions: null, items, added };
  });
  if (!data) notFound();
  const { row } = data;

  if (data.questions) {
    return <WrittenRunner id={row.id} questions={data.questions} deadline={writtenDeadline(row).toISOString()} />;
  }

  const details = row.details?.kind === "written" ? row.details : null;
  const answers = details?.answers ?? {};
  const items = data.items ?? [];
  const missed = items.filter((i) => answers[i.id] !== i.answerIndex);
  const byDomain = row.resultsByDomain as Record<string, DomainResult>;
  const score = Math.round(row.score ?? 0);
  const correct = items.length - missed.length;

  return (
    <DrillFrame title={t("written.title")} mic={false} closeHref="/exam">
      <div className="flex flex-col gap-6 py-8" data-testid="written-result">
        <section className="flex flex-col items-center gap-3 text-center" role="status">
          {row.passed ? <Trophy className="size-20 text-xp" aria-hidden /> : <PartyPopper className="size-20 text-muted-foreground" aria-hidden />}
          <h1 className={cn("text-3xl font-black", row.passed ? "text-primary" : "text-destructive")} data-testid="exam-outcome">
            {row.passed ? t("results.passed") : t("results.failed")}
          </h1>
          <p className="text-lg font-bold">
            <span data-testid="exam-score">{score}</span>% · {t("results.correctOf", { correct, total: items.length })}
          </p>
          <p className="text-sm font-semibold text-muted-foreground">{t("results.passMark", { pass: WRITTEN_PASS })}</p>
        </section>

        <section className="tile flex flex-col gap-4 p-5" aria-labelledby="by-domain" data-testid="domain-results">
          <h2 id="by-domain" className="text-lg font-black">{t("results.byDomain")}</h2>
          <ul className="flex flex-col gap-3">
            {EXAM_DOMAINS.filter((d) => byDomain[d]?.total).map((d) => {
              const r = byDomain[d]!;
              const pct = Math.round((100 * r.correct) / r.total);
              return (
                <li key={d} className="flex flex-col gap-1" data-testid={`domain-${d}`}>
                  <div className="flex items-baseline justify-between gap-3 text-sm font-bold">
                    <span>{t(`domains.${d}`)}</span>
                    <span className="tabular-nums">
                      {r.correct}/{r.total} · {pct}%
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-secondary" style={{ width: `${Math.max(2, pct)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {data.added.length > 0 && (
          <section className="tile flex flex-col gap-3 p-5" aria-labelledby="added-terms" data-testid="added-terms">
            <h2 id="added-terms" className="flex items-center gap-2 text-lg font-black">
              <Zap className="size-5 text-secondary" aria-hidden /> {t("results.addedTitle")}
            </h2>
            <p className="text-sm font-semibold text-muted-foreground">{t("results.addedHint")}</p>
            <ul className="flex flex-wrap gap-2">
              {data.added.map((term) => (
                <li key={term.id} className="rounded-xl bg-secondary-soft px-3 py-1 text-sm font-bold">
                  {term.english} · <span lang="es">{term.spanish}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {missed.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="missed">
            <h2 id="missed" className="text-xl font-black">{t("results.missedTitle", { n: missed.length })}</h2>
            <ul className="flex flex-col gap-3" data-testid="missed-list">
              {missed.map((item) => {
                const choice = answers[item.id];
                return (
                  <li key={item.id} className="tile flex flex-col gap-2 p-4" lang="en">
                    <p className="text-xs font-black uppercase tracking-wide text-muted-foreground" lang={undefined}>
                      {t(`domains.${item.domain}`)}
                    </p>
                    <p className="font-black">{item.question}</p>
                    <p className="flex items-start gap-2 text-sm font-semibold text-destructive">
                      <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>
                        <span className="sr-only">{t("results.yourAnswer")}: </span>
                        {choice === null || choice === undefined ? t("results.noAnswer") : item.options[choice]}
                      </span>
                    </p>
                    <p className="flex items-start gap-2 text-sm font-semibold text-primary">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                      <span>
                        <span className="sr-only">{t("results.correctAnswer")}: </span>
                        {item.options[item.answerIndex]}
                      </span>
                    </p>
                    {item.explanation && <p className="text-sm font-semibold text-muted-foreground">{item.explanation}</p>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-3 pb-6">
          <Link href="/exam" className={buttonVariants({ size: "lg" })}>
            {t("results.backToPrep")}
          </Link>
          <Link href="/exam/written" className={buttonVariants({ size: "lg", variant: "outline" })}>
            {t("results.again")}
          </Link>
        </div>
      </div>
    </DrillFrame>
  );
}
