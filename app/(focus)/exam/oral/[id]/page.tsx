import { and, eq, inArray } from "drizzle-orm";
import { FileText, Mic, PartyPopper, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DrillFrame } from "@/components/drills/drill-frame";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { attempts, examAttempts, scenarios, type DomainResult, type DrillError } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ORAL_PASS, ORAL_SECTIONS } from "@/lib/exam";
import { cn } from "@/lib/utils";
import { OralRunner, type ClientUnit } from "./oral-runner";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exam.oral");
  return { title: t("title") };
}

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OralMockPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const t = await getTranslations("exam");
  const tErr = await getTranslations("drills.errorTypes");

  const data = await withUser(user.id, async (tx) => {
    const [row] = await tx
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.id, id), eq(examAttempts.userId, user.id), eq(examAttempts.type, "oral")));
    if (!row || row.details?.kind !== "oral") return null;
    const units = row.details.units;
    if (!row.finishedAt) {
      // Content for the runner. Consecutive lines are sent without their text.
      const rows = await tx
        .select({ id: scenarios.id, setting: scenarios.setting, lines: scenarios.lines })
        .from(scenarios)
        .where(inArray(scenarios.id, units.map((u) => u.scenarioId)));
      const byId = new Map(rows.map((r) => [r.id, r]));
      const client: ClientUnit[] = [];
      for (const u of units) {
        const s = byId.get(u.scenarioId);
        if (!s) return { row, client: null, errorTypes: [] };
        client.push(
          u.kind === "consecutive"
            ? {
                kind: "consecutive",
                title: u.title,
                setting: s.setting,
                lines: u.items.map((key, i) => ({ key, speaker: s.lines[i]?.speaker ?? "", language: s.lines[i]?.language ?? "en" })),
              }
            : { kind: "sight", title: u.title, setting: s.setting, key: u.items[0]!, text: s.lines.map((l) => l.text).join("\n") },
        );
      }
      return { row, client, errorTypes: [] };
    }
    const ids = row.details.attemptIds ?? [];
    const errs = ids.length
      ? await tx.select({ errors: attempts.errors }).from(attempts).where(and(inArray(attempts.id, ids), eq(attempts.userId, user.id)))
      : [];
    const counts = new Map<DrillError["type"], number>();
    for (const a of errs) for (const e of a.errors) counts.set(e.type, (counts.get(e.type) ?? 0) + 1);
    return { row, client: null, errorTypes: [...counts.entries()].sort((a, b) => b[1] - a[1]) };
  });
  if (!data) notFound();
  const { row } = data;
  const details = row.details?.kind === "oral" ? row.details : null;

  if (!row.finishedAt) {
    if (!data.client) {
      return (
        <DrillFrame title={t("oral.title")} mic={false} closeHref="/exam">
          <p className="py-16 text-center font-bold text-muted-foreground">{t("oralRunner.contentChanged")}</p>
        </DrillFrame>
      );
    }
    return <OralRunner id={row.id} units={data.client} startedAt={row.startedAt.toISOString()} />;
  }

  const byDomain = row.resultsByDomain as Record<string, DomainResult>;
  const score = Math.round(row.score ?? 0);
  const units = details?.units ?? [];
  const unitScores = details?.unitScores ?? [];

  return (
    <DrillFrame title={t("oral.title")} mic={false} closeHref="/exam">
      <div className="flex flex-col gap-6 py-8" data-testid="oral-result">
        <section className="flex flex-col items-center gap-3 text-center" role="status">
          {row.passed ? <Trophy className="size-20 text-xp" aria-hidden /> : <PartyPopper className="size-20 text-muted-foreground" aria-hidden />}
          <h1 className={cn("text-3xl font-black", row.passed ? "text-primary" : "text-destructive")} data-testid="exam-outcome">
            {row.passed ? t("results.passed") : t("results.failed")}
          </h1>
          <p className="text-lg font-bold">
            <span data-testid="exam-score">{score}</span>%
            {row.variant === "short" && <span className="font-semibold text-muted-foreground"> · {t("oral.short")}</span>}
          </p>
          <p className="text-sm font-semibold text-muted-foreground">{t("results.passMark", { pass: ORAL_PASS })}</p>
          {row.variant === "short" && <p className="text-sm font-semibold text-muted-foreground">{t("results.shortNotCounted")}</p>}
        </section>

        <section className="tile flex flex-col gap-4 p-5" aria-labelledby="by-section" data-testid="domain-results">
          <h2 id="by-section" className="text-lg font-black">{t("results.bySection")}</h2>
          <ul className="flex flex-col gap-3">
            {ORAL_SECTIONS.filter((s) => byDomain[s]?.total).map((s) => {
              const r = byDomain[s]!;
              return (
                <li key={s} className="flex flex-col gap-1" data-testid={`domain-${s}`}>
                  <div className="flex items-baseline justify-between gap-3 text-sm font-bold">
                    <span>{t(`domains.${s}`)}</span>
                    <span className="tabular-nums">
                      {r.score ?? 0}% · {t("results.unitsPassed", { passed: r.correct, total: r.total })}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-secondary" style={{ width: `${Math.max(2, r.score ?? 0)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="units">
          <h2 id="units" className="text-xl font-black">{t("results.unitsTitle")}</h2>
          <ul className="flex flex-col gap-2" data-testid="unit-list">
            {units.map((u, i) => (
              <li key={`${u.scenarioId}-${i}`} className="tile flex items-center gap-3 p-4">
                {u.kind === "consecutive" ? <Mic className="size-5 text-secondary" aria-hidden /> : <FileText className="size-5 text-secondary" aria-hidden />}
                <span className="flex flex-1 flex-col">
                  <span className="font-black">{u.title.replace(/^Oral mock · /, "")}</span>
                  <span className="text-sm font-semibold text-muted-foreground">{t(`domains.${u.kind}`)}</span>
                </span>
                <span className={cn("font-black tabular-nums", (unitScores[i] ?? 0) >= ORAL_PASS ? "text-primary" : "text-destructive")}>
                  {unitScores[i] ?? 0}%
                </span>
              </li>
            ))}
          </ul>
        </section>

        {data.errorTypes.length > 0 && (
          <section className="tile flex flex-col gap-3 p-5" aria-labelledby="error-types" data-testid="oral-error-types">
            <h2 id="error-types" className="text-lg font-black">{t("results.errorTypes")}</h2>
            <ul className="flex flex-wrap gap-2">
              {data.errorTypes.map(([type, n]) => (
                <li key={type} className="rounded-xl bg-muted px-3 py-1 text-sm font-bold">
                  {tErr(type)} · {n}
                </li>
              ))}
            </ul>
            <p className="text-sm font-semibold text-muted-foreground">{t("results.weakSpotsHint")}</p>
          </section>
        )}

        <div className="flex flex-col gap-3 pb-6">
          <Link href="/exam" className={buttonVariants({ size: "lg" })}>
            {t("results.backToPrep")}
          </Link>
          <Link href="/exam/oral" className={buttonVariants({ size: "lg", variant: "outline" })}>
            {t("results.again")}
          </Link>
        </div>
      </div>
    </DrillFrame>
  );
}
