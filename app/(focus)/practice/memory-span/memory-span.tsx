"use client";

import { useTranslations } from "next-intl";
import type { DeckOption } from "@/components/add-to-deck";
import { SpeechSequence } from "@/components/drills/speech-sequence";

/** Each round: hear a segment once, repeat it, then interpret it. Segments lengthen. */
export function MemorySpan({ segments, decks }: { segments: { id: string; language: "en" | "es"; text: string }[]; decks: DeckOption[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={tn("memory-span")}
      drill="memory-span"
      decks={decks}
      steps={segments.flatMap((s, round) => [
        {
          id: `${s.id}-repeat`,
          item: `content:memory-span:${s.id}`,
          mode: "repeat" as const,
          instruction: t("memory.repeat", { round: round + 1 }),
          audio: { caption: s.text, lang: s.language, once: true },
        },
        {
          id: `${s.id}-interpret`,
          item: `content:memory-span:${s.id}`,
          mode: "interpret" as const,
          instruction: t(s.language === "en" ? "memory.interpretEs" : "memory.interpretEn"),
          text: undefined,
          audio: undefined,
        },
      ])}
    />
  );
}
