import { Flame, Layers, Medal, Sparkles } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { FeedbackButton } from "@/components/feedback-button";
import { cn } from "@/lib/utils";

/** Top stats strip: level, daily streak, XP and cards due. */
export async function StatsBar({
  level,
  due,
  streak,
  practisedToday,
  xp,
}: {
  level: number;
  due: number;
  streak: number;
  practisedToday: boolean;
  xp: number;
}) {
  const t = await getTranslations("stats");
  return (
    <div className="flex items-center justify-between gap-2 text-sm font-extrabold">
      <span className="inline-flex items-center gap-1.5 text-primary">
        <Medal className="size-6" aria-hidden />
        <span>{t("level", { level })}</span>
      </span>
      <span
        className={cn("inline-flex items-center gap-1", practisedToday ? "text-streak-text" : "text-muted-foreground")}
        title={t("streak", { count: streak })}
        data-testid="streak"
      >
        <Flame className={cn("size-6", practisedToday && "fill-streak/30")} aria-hidden />
        <span aria-hidden>{streak}</span>
        <span className="sr-only">{t("streak", { count: streak })}</span>
      </span>
      <span className="inline-flex items-center gap-1 text-xp-text" title={t("xp", { xp })} data-testid="xp-total">
        <Sparkles className="size-6" aria-hidden />
        <span aria-hidden>{xp}</span>
        <span className="sr-only">{t("xp", { xp })}</span>
      </span>
      <Link
        href="/review"
        className="inline-flex items-center gap-1.5 rounded-xl px-2 py-2 text-secondary outline-none hover:bg-secondary-soft focus-visible:ring-4 focus-visible:ring-ring/40"
        aria-label={t("due", { count: due })}
      >
        <Layers className="size-6" aria-hidden />
        <span data-testid="due-count" className="hidden sm:inline">{t("due", { count: due })}</span>
        <span className="sm:hidden" aria-hidden>{due}</span>
      </Link>
      <FeedbackButton className="-my-2" />
    </div>
  );
}
