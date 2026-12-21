import { and, eq, isNull } from "drizzle-orm";
import { NotebookText, Zap } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LearningPath } from "@/components/learning-path";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { decks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { countDue } from "@/lib/flashcards";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const user = await requireUser();
  const t = await getTranslations();
  const level = user.profile.currentLevel;
  const { due, levelDecks } = await withUser(user.id, async (tx) => ({
    due: await countDue(tx, user.id),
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

      <LearningPath current={level} levels={levels} />
    </div>
  );
}
