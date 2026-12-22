import { count, eq } from "drizzle-orm";
import { BadgeCheck, ChevronRight, ClipboardCheck, FileText, Info, Mic, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { ScoreTrend } from "@/components/exam/score-trend";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { examChecklist } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { CHECKLIST_ITEMS, ORAL_PASS, WRITTEN_MINUTES, WRITTEN_PASS, WRITTEN_QUESTIONS, readiness, recentExamAttempts } from "@/lib/exam";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exam");
  return { title: t("title") };
}

export const dynamic = "force-dynamic";

function ReadyBadge({ ready, streak, label }: { ready: boolean; streak: number; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black uppercase tracking-wide",
        ready ? "bg-primary-soft text-primary-shadow dark:text-primary" : "bg-muted text-muted-foreground",
      )}
      data-testid={`ready-${ready ? "yes" : "no"}`}
    >
      {ready ? <BadgeCheck className="size-4" aria-hidden /> : <Target className="size-4" aria-hidden />}
      {label}
      <span className="sr-only">{streak}</span>
    </span>
  );
}

export default async function ExamPage({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  const user = await requireUser();
  const t = await getTranslations("exam");
  const format = await getFormatter();
  const { empty } = await searchParams;
  const { r, checked, recent } = await withUser(user.id, async (tx) => ({
    r: await readiness(tx, user.id),
    checked: Number((await tx.select({ n: count() }).from(examChecklist).where(eq(examChecklist.userId, user.id)))[0]?.n ?? 0),
    recent: await recentExamAttempts(tx, user.id, 8),
  }));
  const passesInARow = (pts: { passed: boolean }[]) => {
    let n = 0;
    for (let i = pts.length - 1; i >= 0 && pts[i]!.passed; i--) n++;
    return Math.min(n, 2);
  };
  const tz = user.profile.timeZone;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-black">{t("title")}</h1>
        <p className="font-semibold text-muted-foreground">{t("subtitle")}</p>
      </header>

      {empty && (
        <p role="alert" className="tile p-4 font-bold text-destructive">
          {t(empty === "oral" ? "emptyOral" : "emptyWritten")}
        </p>
      )}

      <section
        className={cn("tile flex items-center gap-4 p-5", r.writtenReady && r.oralReady && "border-primary bg-primary-soft")}
        data-testid="readiness"
        aria-labelledby="readiness-title"
      >
        <BadgeCheck className={cn("size-12 shrink-0", r.writtenReady && r.oralReady ? "text-primary" : "text-muted-foreground")} aria-hidden />
        <div>
          <h2 id="readiness-title" className="text-lg font-black">
            {r.writtenReady && r.oralReady ? t("dashboard.readyTitle") : t("dashboard.notReadyTitle")}
          </h2>
          <p className="text-sm font-semibold text-muted-foreground">{t("dashboard.readyRule")}</p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {(
          [
            {
              type: "written" as const,
              icon: FileText,
              href: "/exam/written",
              meta: t("written.meta", { questions: WRITTEN_QUESTIONS, minutes: WRITTEN_MINUTES, pass: WRITTEN_PASS }),
              points: r.written,
              ready: r.writtenReady,
              pass: WRITTEN_PASS,
            },
            {
              type: "oral" as const,
              icon: Mic,
              href: "/exam/oral",
              meta: t("oral.meta", { pass: ORAL_PASS }),
              points: r.oral,
              ready: r.oralReady,
              pass: ORAL_PASS,
            },
          ] as const
        ).map((m) => (
          <section key={m.type} className="tile flex flex-col gap-4 p-5" data-testid={`mock-card-${m.type}`} aria-labelledby={`mock-${m.type}`}>
            <div className="flex items-start gap-3">
              <span className="press flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground [--press-shadow:var(--secondary-shadow)]">
                <m.icon className="size-6" aria-hidden />
              </span>
              <div className="flex flex-1 flex-col gap-1">
                <h2 id={`mock-${m.type}`} className="text-lg font-black">{t(`${m.type}.title`)}</h2>
                <p className="text-sm font-semibold text-muted-foreground">{m.meta}</p>
              </div>
            </div>
            <ReadyBadge
              ready={m.ready}
              streak={passesInARow(m.points)}
              label={m.ready ? t("dashboard.ready") : t("dashboard.passesInARow", { n: passesInARow(m.points) })}
            />
            <ScoreTrend points={m.points} pass={m.pass} label={t("dashboard.trendLabel", { type: t(`${m.type}.title`) })} timeZone={tz} />
            <Link href={m.href} className={cn(buttonVariants({ size: "lg" }), "w-full")}>
              {t("startMock")}
            </Link>
          </section>
        ))}
      </div>

      <section className="tile flex flex-col gap-3 p-5" aria-labelledby="weakest" data-testid="weakest-domains">
        <h2 id="weakest" className="text-lg font-black">{t("dashboard.weakest")}</h2>
        {r.domains.length === 0 ? (
          <p className="text-sm font-semibold text-muted-foreground">{t("dashboard.weakestEmpty")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {r.domains.map((d) => (
              <li key={`${d.type}-${d.key}`} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3 text-sm font-bold">
                  <span>
                    {t(`domains.${d.key}` as "domains.ethics")}{" "}
                    <span className="font-semibold text-muted-foreground">· {t(`${d.type}.title`)}</span>
                  </span>
                  <span className="tabular-nums">{d.percent}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-secondary" style={{ width: `${Math.max(2, d.percent)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href="/exam/checklist"
        className="tile flex items-center gap-4 p-5 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
        data-testid="checklist-link"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
          <ClipboardCheck className="size-7" aria-hidden />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="text-lg font-black">{t("checklist.title")}</span>
          <span className="text-sm font-semibold text-muted-foreground">
            {t("checklist.progress", { done: checked, total: CHECKLIST_ITEMS.length })}
          </span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
      </Link>

      {recent.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="recent-mocks">
          <h2 id="recent-mocks" className="text-xl font-black">{t("recent")}</h2>
          <ul className="flex flex-col gap-2" data-testid="recent-mocks">
            {recent.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/exam/${a.type}/${a.id}`}
                  className="tile flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
                >
                  {a.type === "written" ? <FileText className="size-5 text-secondary" aria-hidden /> : <Mic className="size-5 text-secondary" aria-hidden />}
                  <span className="flex flex-1 flex-col">
                    <span className="font-black">
                      {t(`${a.type}.title`)}
                      {a.variant === "short" && <span className="font-semibold text-muted-foreground"> · {t("oral.short")}</span>}
                    </span>
                    <span className="text-sm font-semibold text-muted-foreground">
                      {format.dateTime(a.startedAt, { dateStyle: "medium", timeStyle: "short", timeZone: tz })}
                    </span>
                  </span>
                  <span className="text-sm font-black">
                    {a.finishedAt ? (
                      <span className={a.passed ? "text-primary" : "text-destructive"}>
                        {Math.round(a.score ?? 0)}% · {a.passed ? t("dashboard.pass") : t("dashboard.fail")}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{t("inProgress")}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="flex items-start gap-2 rounded-2xl bg-muted p-4 text-sm font-semibold" role="note">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t("notACourse")}
      </p>
    </div>
  );
}
