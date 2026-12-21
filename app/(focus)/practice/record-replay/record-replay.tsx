"use client";

import { useTranslations } from "next-intl";
import type { DeckOption } from "@/components/add-to-deck";
import { SpeechSequence } from "@/components/drills/speech-sequence";
import type { ScenarioSummary } from "@/lib/drills/scenarios";

/** Dialogue, line by line: hear it, interpret it aloud, see the comparison. */
export function RecordReplay({ scenario, decks, notes }: { scenario: ScenarioSummary; decks: DeckOption[]; notes: boolean }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={tn("record-replay")}
      drill="record-replay"
      decks={decks}
      closeHref="/practice/record-replay"
      steps={scenario.lines.map((line, i) => ({
        item: `scenario:${scenario.id}:${i}`,
        mode: "interpret",
        instruction: t(line.language === "en" ? "interpretIntoEs" : "interpretIntoEn", { speaker: line.speaker }),
        audio: { caption: line.text, lang: line.language },
        pad: notes,
      }))}
      intro={<h1 className="mt-4 text-center text-lg font-black">{scenario.title}</h1>}
    />
  );
}
