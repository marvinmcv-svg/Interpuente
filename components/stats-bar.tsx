import { Layers, Medal } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

/** Top stats strip: current level and cards due. (Streak and XP arrive in Phase 2.) */
export async function StatsBar({ level, due }: { level: number; due: number }) {
  const t = await getTranslations("stats");
  return (
    <div className="flex items-center justify-between gap-3 text-sm font-extrabold">
      <span className="inline-flex items-center gap-1.5 text-primary" title={t("level", { level })}>
        <Medal className="size-6" aria-hidden />
        {t("level", { level })}
      </span>
      <Link
        href="/review"
        className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-secondary outline-none hover:bg-secondary-soft focus-visible:ring-4 focus-visible:ring-ring/40"
      >
        <Layers className="size-6" aria-hidden />
        <span data-testid="due-count">{t("due", { count: due })}</span>
      </Link>
    </div>
  );
}
