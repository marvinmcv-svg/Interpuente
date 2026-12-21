"use client";

import { NotebookPen } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useRef, useState } from "react";
import type { DeckOption } from "@/components/add-to-deck";
import { CheckPadButton } from "@/components/notepad/check-pad-button";
import { NotePad, type NotePadHandle } from "@/components/notepad/note-pad";
import type { PadInput } from "@/lib/notes/pad-schema";
import { Button } from "@/components/ui/button";
import type { AttemptResult } from "@/lib/drills/types";
import { cn } from "@/lib/utils";
import { AttemptResultView } from "./attempt-result";
import { PlayButton } from "./play-button";
import { RecordPanel } from "./record-panel";
import { submitAttempt } from "./submit";

export type SpeechStepProps = {
  drill: string;
  item: string;
  mode: "interpret" | "repeat";
  instruction: string;
  /** Audio prompt (TTS). Omit for read-aloud tasks such as sight translation. */
  audio?: { caption: string; lang: "en" | "es"; once?: boolean; captionHidden?: boolean };
  /** Text shown on screen (sight translation). */
  text?: { body: string; lang: "en" | "es" };
  /** Show the note pad beside the drill; strokes sync to the audio. */
  pad?: boolean | "exam";
  /** Start the audio when recording starts (shadowing). */
  playWithRecording?: boolean;
  decks: DeckOption[];
  continueLabel?: string;
  onDone: (result: AttemptResult) => void;
  /** Extra content above the prompt (timers etc.). */
  header?: React.ReactNode;
};

export function SpeechStep(props: SpeechStepProps) {
  const t = useTranslations("drills");
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [notes, setNotes] = useState<Omit<PadInput, "drillType" | "itemKey"> | null>(null);
  const [showPad, setShowPad] = useState(true);
  const padRef = useRef<NotePadHandle>(null);
  const audioStart = useRef<number | null>(null);
  const padOpened = useRef<number>(0);
  const [playSignal, setPlaySignal] = useState(0);

  // The pad clock: ms since the drill audio started (or since the pad opened).
  const clock = useCallback(() => {
    if (!padOpened.current) padOpened.current = performance.now();
    return performance.now() - (audioStart.current ?? padOpened.current);
  }, []);

  const submit = async (audio: Blob) => {
    const snapshot = props.pad ? padRef.current?.snapshot() : null;
    const hasInk = snapshot && snapshot.strokes.length > 0;
    const res = await submitAttempt({
      audio,
      drill: props.drill,
      item: props.item,
      mode: props.mode,
      pad: hasInk ? { ...snapshot, drillType: props.drill, itemKey: props.item } : null,
    });
    if (hasInk) setNotes(snapshot);
    setResult(res);
  };

  const prompt = (
    <div className="flex flex-col items-center gap-4">
      {props.header}
      <h2 className="text-center text-xl font-black">{props.instruction}</h2>
      {props.audio && (
        <PlayButton
          item={props.item}
          caption={props.audio.caption}
          lang={props.audio.lang}
          once={props.audio.once}
          captionHidden={props.audio.captionHidden ?? true}
          playSignal={playSignal}
          onStart={(at) => {
            if (audioStart.current === null) audioStart.current = at;
          }}
        />
      )}
      {props.text && (
        <article lang={props.text.lang} className="tile w-full whitespace-pre-line p-5 text-lg font-semibold leading-relaxed" data-testid="source-text">
          {props.text.body}
        </article>
      )}
    </div>
  );

  return (
    <div className={cn("flex flex-1 flex-col gap-6 py-6", props.pad && "md:grid md:grid-cols-2 md:items-start")}>
      <div className="flex flex-col gap-6">
        {result ? (
          <>
            <AttemptResultView result={result} decks={props.decks} />
            {notes && (
              <CheckPadButton item={props.item} strokes={notes.strokes} pageCount={notes.pageCount} pageStyle={notes.pageStyle} />
            )}
            <Button size="lg" onClick={() => props.onDone(result)} data-testid="continue" autoFocus>
              {props.continueLabel ?? t("continue")}
            </Button>
          </>
        ) : (
          prompt
        )}
      </div>
      {props.pad && (
        <div className="flex flex-col gap-2">
          <Button variant="outline" size="sm" className="self-start md:hidden" onClick={() => setShowPad((s) => !s)} aria-expanded={showPad}>
            <NotebookPen className="size-4" aria-hidden /> {showPad ? t("hideNotes") : t("showNotes")}
          </Button>
          <div className={cn(!showPad && "hidden md:block", result && "pointer-events-none opacity-60")}>
            <NotePad ref={padRef} mode={props.pad === "exam" ? "exam" : "practice"} clock={clock} />
          </div>
        </div>
      )}
      {!result && (
        <div className="md:col-span-2">
          <RecordPanel
            onSubmit={submit}
            onRecordStart={() => {
              if (props.playWithRecording) setPlaySignal((n) => n + 1);
            }}
          />
        </div>
      )}
    </div>
  );
}
