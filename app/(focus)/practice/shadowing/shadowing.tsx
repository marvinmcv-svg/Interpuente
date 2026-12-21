"use client";

import { useTranslations } from "next-intl";
import type { DeckOption } from "@/components/add-to-deck";
import { SpeechSequence } from "@/components/drills/speech-sequence";

/** Repeat the audio in the same language, a beat behind. Recording starts the audio. */
export function Shadowing({ items, decks }: { items: { key: string; text: string; lang: "en" | "es" }[]; decks: DeckOption[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={tn("shadowing")}
      drill="shadowing"
      decks={decks}
      steps={items.map((it) => ({
        item: it.key,
        mode: "repeat" as const,
        instruction: t("shadowing.instruction"),
        audio: { caption: it.text, lang: it.lang },
        playWithRecording: true,
      }))}
    />
  );
}
