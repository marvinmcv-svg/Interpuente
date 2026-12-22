import { and, eq, isNull } from "drizzle-orm";
import { ChevronRight, Dumbbell, Flame, GraduationCap, NotebookText, Zap } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LearningPath } from "@/components/learning-path";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { decks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { countDue } from "@/lib/flashcards";
import { streakDays, suggestedDrill, unlockedLevel } from "@/lib/progress";
import { DRILL_ICONS, DRILL_TONES } from "@/components/drills/drill-icon";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const user = await requireUser();
  const t = await getTranslations();
  const level = user.profile.currentLevel;
  const { due, levelDecks, drill, streak } = await withUser(user.id, async (tx) => ({
    due: await countDue(tx, user.id),
    drill: await suggestedDrill(tx, user.id, unlockedLevel(user.profile)),
    streak: await streakDays(tx, user.id, user.profile.timeZone),
    levelDecks: await tx
      .select({ id: decks.id, level: decks.level })
      .from(decks)
      .where(and(isNull(decks.ownerId), eq(decks.kind, "level"))),
  }));
  const levels = [1, 2, 3, 4, 5].map((n) => ({
    level: n,
    deckId: levelDecks.find((d) => d.level === n)?.id ?? null,
  }));

  return (
    <div className="flex flex-col gap-6">
      {/* Unit banner */}
      <section className="press flex items-center justify-between gap-4 rounded-2xl bg-primary p-5 text-primary-foreground [--press-shadow:var(--primary-shadow)]">
        <div>
          <p className="text-xs font-black uppercase tracking-widest opacity-80">
            {t("home.unit", { level })}
          </p>
          <h1 className="text-2xl font-black">{t(`levels.${level}.name` as "levels.1.name")}</h1>
          <p className="mt-1 text-sm font-semibold opacity-90">
            {t(`levels.${level}.blurb` as "levels.1.blurb")}
          </p>
        </div>
        <NotebookText className="hidden size-12 shrink-0 opacity-80 sm:block" aria-hidden />
      </section>

      {/* Cards due */}
      <section className="tile flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
            <Zap className="size-8" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-black">{t("home.dueTitle")}</h2>
            <p className="text-sm font-semibold text-muted-foreground">
              {due > 0 ? t("stats.due", { count: due }) : t("home.dueNone")}
            </p>
          </div>
        </div>
        <Link
          href={due > 0 ? "/review" : "/glossary"}
          className={cn(buttonVariants({ variant: due > 0 ? "secondary" : "outline" }), "w-full sm:w-auto")}
        >
          {due > 0 ? t("home.startReview") : t("home.browseGlossary")}
        </Link>
      </section>

      {/* Suggested drill and streak */}
      <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <Link
          href={`/practice/${drill.id}`}
          className="tile flex items-center gap-4 p-5 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
          data-testid="suggested-drill"
        >
          {(() => {
            const Icon = DRILL_ICONS[drill.id] ?? Dumbbell;
            return (
              <span className={cn("press flex size-14 shrink-0 items-center justify-center rounded-2xl", DRILL_TONES[drill.id])}>
                <Icon className="size-8" aria-hidden />
              </span>
            );
          })()}
          <span className="flex flex-col">
            <span className="text-xs font-black uppercase tracking-wide text-muted-foreground">{t("home.suggested")}</span>
            <span className="text-lg font-black">{t(`drillNames.${drill.id}`)}</span>
            <span className="text-sm font-semibold text-muted-foreground">{t(`drillBlurbs.${drill.id}`)}</span>
          </span>
        </Link>
        <section className="tile flex items-center gap-3 p-5" aria-label={t("stats.streak", { count: streak.days })}>
          <Flame className={cn("size-10", streak.today ? "fill-streak/30 text-streak" : "text-muted-foreground")} aria-hidden />
          <span className="flex flex-col">
            <span className="text-2xl font-black">{streak.days}</span>
            <span className="text-sm font-semibold text-muted-foreground">{streak.today ? t("home.streakToday") : t("home.streakKeep")}</span>
          </span>
        </section>
      </div>

      <LearningPath current={level} levels={levels} />

      <Link
        href="/exam"
        className="tile flex items-center gap-4 p-5 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
        data-testid="exam-prep-link"
      >
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
          <GraduationCap className="size-8" aria-hidden />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="text-lg font-black">{t("home.examTitle")}</span>
          <span className="text-sm font-semibold text-muted-foreground">{t("home.examBlurb")}</span>
        </span>
        <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
      </Link>
    </div>
  );
}
