"use client";

import { useTranslations } from "next-intl";
import { answerEthics } from "@/app/actions/drills";
import { McqRunner } from "@/components/drills/mcq-runner";
import type { EthicsQuestion } from "@/lib/drills/ethics";

export function EthicsDrill({ questions, locale }: { questions: EthicsQuestion[]; locale: "en" | "es" }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <McqRunner
      title={tn("ethics")}
      questions={questions.map((q) => ({
        id: q.id,
        prompt: (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-black uppercase tracking-wide text-secondary">{t("ethics.prompt")}</p>
            <p className="text-xl font-bold leading-relaxed" lang={locale}>
              {q.situation[locale]}
            </p>
          </div>
        ),
        options: q.options.map((o) => ({ value: String(o.index), label: o.text[locale], lang: locale })),
      }))}
      check={async (q, value) => {
        const res = await answerEthics({ scenarioId: q.id, choice: Number(value) });
        if (!res.ok) return null;
        return {
          correct: res.correct,
          correctValue: String(res.bestIndex),
          explanation: res.explanation?.[locale],
          xp: res.xp,
        };
      }}
    />
  );
}
