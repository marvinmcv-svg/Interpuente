"use client";

import { useTranslations } from "next-intl";
import type { DeckOption } from "@/components/add-to-deck";
import { SightTimer, sightSeconds } from "@/components/drills/sight-timer";
import { SpeechSequence } from "@/components/drills/speech-sequence";
import type { AttemptResult } from "@/lib/drills/types";
import type { ScenarioSummary } from "@/lib/drills/scenarios";

/** English form on screen; read it aloud in Spanish against a timer. */
export function SightTranslation({
  forms,
  decks,
  closeHref = "/practice/sight-translation",
  title,
  onComplete,
  renderDone,
}: {
  forms: ScenarioSummary[];
  decks: DeckOption[];
  closeHref?: string;
  title?: string;
  onComplete?: (r: AttemptResult[]) => void;
  renderDone?: (r: AttemptResult[]) => React.ReactNode;
}) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={title ?? tn("sight-translation")}
      drill="sight-translation"
      decks={decks}
      closeHref={closeHref}
      onComplete={onComplete}
      renderDone={renderDone}
      steps={forms.map((f) => {
        const body = f.lines.map((l) => l.text).join("\n");
        return {
          item: `scenario:${f.id}:all`,
          mode: "interpret" as const,
          instruction: t("sight.instruction", { title: f.title }),
          text: { body, lang: f.lines[0]?.language ?? "en" },
          header: <SightTimer seconds={sightSeconds(body)} />,
        };
      })}
    />
  );
}
