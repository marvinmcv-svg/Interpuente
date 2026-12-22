import { Gauge } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import type { AiQuota } from "@/lib/ai/usage";

/** Shown on every screen once the learner's monthly AI limit is reached. */
export async function AiLimitBanner({ quota }: { quota: AiQuota }) {
  if (!quota.reached) return null;
  const t = await getTranslations("ai");
  const format = await getFormatter();
  return (
    <div role="status" data-testid="ai-limit-banner" className="flex items-center justify-center gap-2 bg-destructive-soft px-4 py-2 text-center text-sm font-extrabold text-destructive">
      <Gauge className="size-4 shrink-0" aria-hidden />
      {t("limitBanner", { date: format.dateTime(quota.resetsAt, { month: "long", day: "numeric", timeZone: "UTC" }) })}
    </div>
  );
}
