"use client";

import { Scale } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { DeckOption } from "@/components/add-to-deck";
import { SpeechSequence } from "@/components/drills/speech-sequence";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Segment = { id: string; language: "en" | "es"; text: string; seconds: number };

function instruction(t: ReturnType<typeof useTranslations>, s: Segment) {
  return t(s.language === "en" ? "notesEx.listenNoteEs" : "notesEx.listenNoteEn", { seconds: s.seconds });
}

/** Hear a passage, take notes, then interpret it from your notes. */
export function ReadBack({ segments, decks }: { segments: Segment[]; decks: DeckOption[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={tn("read-back")}
      drill="read-back"
      decks={decks}
      closeHref="/notes"
      steps={segments.map((s) => ({
        item: `content:growing:${s.id}`,
        mode: "interpret" as const,
        instruction: instruction(t, s),
        audio: { caption: s.text, lang: s.language, once: true },
        pad: true,
      }))}
    />
  );
}

/** The same task with passages from 15 seconds to over a minute. */
export function GrowingSegments({ segments, decks }: { segments: Segment[]; decks: DeckOption[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={tn("growing-segments")}
      drill="growing-segments"
      decks={decks}
      closeHref="/notes"
      steps={segments.map((s) => ({
        item: `content:growing:${s.id}`,
        mode: "interpret" as const,
        instruction: instruction(t, s),
        audio: { caption: s.text, lang: s.language, once: true },
        pad: true,
      }))}
    />
  );
}

/** One passage from memory, a longer one with notes, then the two scores side by side. */
export function NotesVsMemory({ memory, notes, decks }: { memory: Segment; notes: Segment; decks: DeckOption[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <SpeechSequence
      title={tn("notes-vs-memory")}
      drill="notes-vs-memory-memory"
      decks={decks}
      closeHref="/notes"
      steps={[
        {
          item: `content:growing:${memory.id}`,
          drill: "notes-vs-memory-memory",
          mode: "interpret",
          instruction: t("notesEx.fromMemory", { seconds: memory.seconds }),
          audio: { caption: memory.text, lang: memory.language, once: true },
        },
        {
          item: `content:growing:${notes.id}`,
          drill: "notes-vs-memory-notes",
          mode: "interpret",
          instruction: t("notesEx.withNotes", { seconds: notes.seconds }),
          audio: { caption: notes.text, lang: notes.language, once: true },
          pad: true,
        },
      ]}
      renderDone={(results) => {
        const [m, n] = results;
        return (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="drill-complete">
            <Scale className="size-16 text-secondary" aria-hidden />
            <h2 className="text-3xl font-black">{t("notesEx.compareTitle")}</h2>
            <dl className="grid w-full max-w-sm grid-cols-2 gap-3">
              <div className="tile p-4">
                <dt className="text-xs font-black uppercase text-muted-foreground">{t("notesEx.memory")}</dt>
                <dd className="text-3xl font-black">{m?.score ?? "—"}</dd>
              </div>
              <div className="tile p-4">
                <dt className="text-xs font-black uppercase text-muted-foreground">{t("notesEx.notes")}</dt>
                <dd className="text-3xl font-black">{n?.score ?? "—"}</dd>
              </div>
            </dl>
            <p className="max-w-md font-semibold text-muted-foreground">{t("notesEx.compareNote")}</p>
            <Link href="/notes" className={cn(buttonVariants({ size: "lg" }), "w-full max-w-sm")}>
              {t("continue")}
            </Link>
          </div>
        );
      }}
    />
  );
}
