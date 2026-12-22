import { ChevronRight, Dumbbell } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import type { ScenarioSummary } from "@/lib/drills/scenarios";
import { DrillFrame } from "./drill-frame";

/** List of scenarios to start a drill with. */
export async function ScenarioPicker({
  title,
  intro,
  scenarios,
  hrefFor,
}: {
  title: string;
  intro: string;
  scenarios: ScenarioSummary[];
  hrefFor: (s: ScenarioSummary) => string;
}) {
  const t = await getTranslations("drills");
  return (
    <DrillFrame title={title} mic={false}>
      <div className="flex flex-col gap-4 py-6">
        <h1 className="text-2xl font-black">{title}</h1>
        <p className="font-semibold text-muted-foreground">{intro}</p>
        {scenarios.length === 0 ? (
          <EmptyState icon={Dumbbell} title={t("noContent")} body={t("noContentBody")} />
        ) : (
          <ul className="flex flex-col gap-3">
            {scenarios.map((s) => (
              <li key={s.id}>
                <Link
                  href={hrefFor(s)}
                  className="tile flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-black">{s.title}</span>
                    <span className="text-sm font-semibold text-muted-foreground">
                      {t("scenarioMeta", { level: s.level, lines: s.lines.length })}
                      {s.setting ? ` · ${s.setting}` : ""}
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DrillFrame>
  );
}
