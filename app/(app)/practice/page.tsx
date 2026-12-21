import { Captions, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { DRILL_ICONS, DRILL_TONES } from "@/components/drills/drill-icon";
import { WeeklySummaryCard } from "@/components/weekly-summary";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { DRILLS, isDrillUnlocked } from "@/lib/drills/catalog";
import { unlockedLevel, weeklySummary } from "@/lib/progress";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("practice");
  return { title: t("title") };
}

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ locked?: string }> }) {
  const user = await requireUser();
  const t = await getTranslations();
  const { locked } = await searchParams;
  const level = unlockedLevel(user.profile);
  const summary = await withUser(user.id, (tx) => weeklySummary(tx, user.id));
  const lockedDrill = DRILLS.find((d) => d.id === locked);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-black">{t("practice.title")}</h1>
        <p className="font-semibold text-muted-foreground">{t("practice.subtitle")}</p>
      </div>
      {lockedDrill && (
        <p role="status" className="rounded-2xl bg-secondary-soft p-4 font-bold text-secondary-shadow dark:text-secondary">
          {t("practice.lockedNotice", { drill: t(`drillNames.${lockedDrill.id}`), level: lockedDrill.levels[0] })}
        </p>
      )}
      <Link
        href="/captions"
        className="press flex items-center gap-4 rounded-2xl bg-secondary p-5 text-secondary-foreground outline-none [--press-shadow:var(--secondary-shadow)] focus-visible:ring-4 focus-visible:ring-ring/40"
        data-testid="captions-entry"
      >
        <Captions className="size-10 shrink-0" aria-hidden />
        <span className="flex flex-col">
          <span className="text-lg font-black">{t("captions.title")}</span>
          <span className="text-sm font-semibold opacity-90">{t("captions.blurb")}</span>
        </span>
      </Link>
      <ul className="grid gap-3 sm:grid-cols-2">
        {DRILLS.map((d) => {
          const Icon = DRILL_ICONS[d.id]!;
          const open = isDrillUnlocked(d, level);
          const body = (
            <>
              <span
                className={cn(
                  "press flex size-14 shrink-0 items-center justify-center rounded-2xl",
                  open ? DRILL_TONES[d.id] : "bg-level-locked text-muted-foreground [--press-shadow:var(--level-locked-shadow)]",
                )}
              >
                {open ? <Icon className="size-7" aria-hidden /> : <Lock className="size-6" aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-black">{t(`drillNames.${d.id}`)}</span>
                <span className="text-sm font-semibold text-muted-foreground">{t(`drillBlurbs.${d.id}`)}</span>
                <span className="mt-1 text-xs font-black uppercase tracking-wide text-muted-foreground">
                  {d.levels[0] === d.levels[1]
                    ? t("practice.levelOne", { level: d.levels[0] })
                    : t("practice.levelRange", { from: d.levels[0], to: d.levels[1] })}
                </span>
              </span>
            </>
          );
          return (
            <li key={d.id}>
              {open ? (
                <Link
                  href={`/practice/${d.id}`}
                  className="tile flex items-center gap-4 p-4 outline-none transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
                >
                  {body}
                </Link>
              ) : (
                <div className="tile flex items-center gap-4 p-4 opacity-70" aria-label={`${t(`drillNames.${d.id}`)}: ${t("practice.locked", { level: d.levels[0] })}`}>
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <WeeklySummaryCard summary={summary} />
    </div>
  );
}
