import { and, eq, isNull } from "drizzle-orm";
import { ArrowLeft, Lock, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DRILL_ICONS, DRILL_TONES } from "@/components/drills/drill-icon";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { decks, levelProgress } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { DRILLS, PASS_MARK } from "@/lib/drills/catalog";
import { unlockedLevel } from "@/lib/progress";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }) {
  const t = await getTranslations("home");
  return { title: t("unit", { level: (await params).n }) };
}

export default async function LevelPage({ params }: { params: Promise<{ n: string }> }) {
  const user = await requireUser();
  const n = Number((await params).n);
  if (!Number.isInteger(n) || n < 1 || n > 5) notFound();
  const t = await getTranslations();
  const unlocked = unlockedLevel(user.profile);
  const current = user.profile.currentLevel;
  const { deck, progress } = await withUser(user.id, async (tx) => ({
    deck: (await tx.select({ id: decks.id }).from(decks).where(and(isNull(decks.ownerId), eq(decks.kind, "level"), eq(decks.level, n))))[0],
    progress: (await tx.select().from(levelProgress).where(and(eq(levelProgress.userId, user.id), eq(levelProgress.level, n + 1))))[0],
  }));
  const drills = DRILLS.filter((d) => d.levels[0] <= n && n <= d.levels[1]);
  const passed = current > n;

  if (n > unlocked) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <Lock className="size-14 text-muted-foreground" aria-hidden />
        <h1 className="text-2xl font-black">{t(`levels.${n}.name` as "levels.1.name")}</h1>
        <p className="font-semibold text-muted-foreground">{t("home.lockedHint", { level: n - 1 })}</p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          {t("levelPage.back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm font-extrabold text-secondary">
        <ArrowLeft className="size-4" aria-hidden /> {t("levelPage.back")}
      </Link>
      <header className="press rounded-2xl bg-primary p-5 text-primary-foreground [--press-shadow:var(--primary-shadow)]">
        <p className="text-xs font-black uppercase tracking-widest opacity-80">{t("home.unit", { level: n })}</p>
        <h1 className="text-2xl font-black">{t(`levels.${n}.name` as "levels.1.name")}</h1>
        <p className="mt-1 text-sm font-semibold opacity-90">{t(`levels.${n}.blurb` as "levels.1.blurb")}</p>
      </header>

      {deck && (
        <Link href={`/review?deck=${deck.id}`} className="tile flex items-center gap-4 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
            <Zap className="size-7" aria-hidden />
          </span>
          <span className="font-black">{t("home.studyLevelDeck", { level: n })}</span>
        </Link>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="level-drills">
        <h2 id="level-drills" className="text-xl font-black">{t("levelPage.drills")}</h2>
        {drills.length === 0 ? (
          <p className="font-semibold text-muted-foreground">{t("levelPage.noDrills")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {drills.map((d) => {
              const Icon = DRILL_ICONS[d.id]!;
              return (
                <li key={d.id}>
                  <Link href={`/practice/${d.id}`} className="tile flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
                    <span className={cn("press flex size-12 shrink-0 items-center justify-center rounded-2xl", DRILL_TONES[d.id])}>
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <span className="font-black">{t(`drillNames.${d.id}`)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="tile flex flex-col gap-3 p-5" aria-labelledby="checkpoint-title">
        <h2 id="checkpoint-title" className="flex items-center gap-2 text-xl font-black">
          <Trophy className="size-6 text-xp-shadow dark:text-xp" aria-hidden /> {t("checkpoint.title", { level: n })}
        </h2>
        <p className="font-semibold text-muted-foreground">{t(`checkpoint.describe.${n}` as "checkpoint.describe.1", { pass: PASS_MARK })}</p>
        {passed ? (
          <p className="font-black text-primary" data-testid="checkpoint-passed">
            {progress?.checkpointScore != null ? t("levelPage.passedWith", { score: progress.checkpointScore }) : t("checkpoint.alreadyPassed")}
          </p>
        ) : current === n && n < 5 ? (
          <Link href={`/checkpoint/${n}`} className={buttonVariants({ size: "lg" })} data-testid="start-checkpoint">
            {t("levelPage.startCheckpoint")}
          </Link>
        ) : n === 5 ? (
          <Link href="/exam" className={buttonVariants({ size: "lg" })} data-testid="open-exam-prep">
            {t("checkpoint.openPrep")}
          </Link>
        ) : (
          <p className="font-semibold text-muted-foreground">{t("checkpoint.notYet")}</p>
        )}
      </section>
    </div>
  );
}
