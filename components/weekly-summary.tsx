import { BarChart3 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { WeeklySummary } from "@/lib/progress";

/** Last seven days: drills, XP, average score and the most common error types. */
export async function WeeklySummaryCard({ summary }: { summary: WeeklySummary }) {
  const t = await getTranslations("weekly");
  const te = await getTranslations("drills.errorTypes");
  const max = Math.max(1, ...summary.errorTypes.map((e) => e.count));
  return (
    <section className="tile flex flex-col gap-4 p-5" aria-labelledby="weekly-title" data-testid="weekly-summary">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f3e8ff] text-[#7c3aed] dark:bg-[#2e1f45] dark:text-[#c4a5ff]">
          <BarChart3 className="size-6" aria-hidden />
        </span>
        <h2 id="weekly-title" className="text-lg font-black">
          {t("title")}
        </h2>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-muted p-3">
          <dt className="text-xs font-black uppercase text-muted-foreground">{t("drills")}</dt>
          <dd className="text-2xl font-black">{summary.attempts}</dd>
        </div>
        <div className="rounded-2xl bg-muted p-3">
          <dt className="text-xs font-black uppercase text-muted-foreground">{t("xp")}</dt>
          <dd className="text-2xl font-black text-xp-shadow dark:text-xp">{summary.xp}</dd>
        </div>
        <div className="rounded-2xl bg-muted p-3">
          <dt className="text-xs font-black uppercase text-muted-foreground">{t("average")}</dt>
          <dd className="text-2xl font-black">{summary.averageScore ?? "—"}</dd>
        </div>
      </dl>
      <div>
        <h3 className="mb-2 text-sm font-black">{t("commonErrors")}</h3>
        {summary.errorTypes.length === 0 ? (
          <p className="text-sm font-semibold text-muted-foreground">{t("noErrors")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {summary.errorTypes.map((e) => (
              <li key={e.type} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-2 text-sm font-bold">
                <span>{te(e.type)}</span>
                <span className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-[#ce82ff]" style={{ width: `${(e.count / max) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">{e.count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
