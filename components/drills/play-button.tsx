"use client";

import { Captions, CaptionsOff, Loader2, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useItemAudio } from "./use-item-audio";

/**
 * Big speaker button that plays a practice item. The text is available as a
 * caption (accessibility), hidden by default during listening drills.
 * `once` allows a single play, as in the exam; `captionToggle={false}` hides
 * the text toggle too (exam segments must be heard, not read).
 */
export function PlayButton({
  item,
  caption,
  lang,
  once = false,
  captionHidden = true,
  onStart,
  onEnd,
  className,
  playSignal = 0,
  captionToggle = true,
}: {
  item: string;
  caption: string;
  lang: "en" | "es";
  once?: boolean;
  captionHidden?: boolean;
  onStart?: (at: number) => void;
  onEnd?: () => void;
  className?: string;
  /** Increment to start playback from outside (e.g. when recording starts). */
  playSignal?: number;
  captionToggle?: boolean;
}) {
  const t = useTranslations("drills");
  const [showCaption, setShowCaption] = useState(!captionHidden);
  const audio = useItemAudio(item, { onStart, onEnd });
  const { play } = audio;
  useEffect(() => {
    if (playSignal > 0) void play();
  }, [playSignal, play]);
  const disabled = audio.state === "loading" || audio.state === "playing" || (once && audio.plays > 0);
  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <button
        type="button"
        onClick={audio.play}
        disabled={disabled}
        data-testid="play-audio"
        aria-label={audio.plays ? t("replay") : t("play")}
        className="press flex size-24 items-center justify-center rounded-3xl bg-secondary text-secondary-foreground outline-none [--press-shadow:var(--secondary-shadow)] focus-visible:ring-4 focus-visible:ring-ring/40 disabled:opacity-60"
      >
        {audio.state === "loading" ? (
          <Loader2 className="size-10 animate-spin" aria-hidden />
        ) : (
          <Volume2 className={cn("size-12", audio.state === "playing" && "animate-pulse")} aria-hidden />
        )}
      </button>
      <p className="text-sm font-bold text-muted-foreground" aria-live="polite">
        {audio.state === "playing"
          ? t("playing")
          : once && audio.plays > 0
            ? t("playedOnce")
            : audio.plays
              ? t("replay")
              : t("play")}
      </p>
      {audio.state === "error" && (
        <p role="alert" className="font-bold text-destructive">
          {t(`errors.${audio.errorCode === "ai_cap_reached" ? "capReached" : audio.errorCode === "ai_not_configured" ? "notConfigured" : "audio"}`)}
        </p>
      )}
      {captionToggle && (
        <button
          type="button"
          onClick={() => setShowCaption((s) => !s)}
          aria-pressed={showCaption}
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-extrabold uppercase tracking-wide text-secondary outline-none hover:bg-secondary-soft focus-visible:ring-4 focus-visible:ring-ring/40"
        >
          {showCaption ? <CaptionsOff className="size-4" aria-hidden /> : <Captions className="size-4" aria-hidden />}
          {showCaption ? t("hideText") : t("showText")}
        </button>
      )}
      {captionToggle && showCaption && (
        <p lang={lang} className="tile max-w-xl whitespace-pre-line p-4 text-center text-lg font-bold" data-testid="caption">
          {caption}
        </p>
      )}
    </div>
  );
}
