"use client";

import { Loader2, Mic, RotateCcw, Square } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { errorKey } from "./submit";
import { useRecorder } from "./use-recorder";

/**
 * Bottom panel: record, stop, re-record, then submit for scoring.
 * `onSubmit` receives the recording; throw to show an error.
 */
export function RecordPanel({
  onSubmit,
  disabled = false,
  maxSeconds = 180,
  submitLabel,
  autoSubmit = false,
  onRecordStart,
}: {
  onSubmit: (audio: Blob) => Promise<void>;
  disabled?: boolean;
  maxSeconds?: number;
  submitLabel?: string;
  autoSubmit?: boolean;
  onRecordStart?: () => void;
}) {
  const t = useTranslations("drills");
  const rec = useRecorder({ maxSeconds });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (blob: Blob | null) => {
    if (!blob) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(blob);
      rec.reset();
    } catch (err) {
      setError(t(`errors.${errorKey(err)}`));
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    const blob = await rec.stop();
    if (autoSubmit) await submit(blob);
  };

  return (
    <div className="sticky bottom-0 -mx-4 mt-auto border-t-2 border-border bg-background px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
      {(error || rec.state === "denied" || rec.state === "unsupported") && (
        <p role="alert" className="mb-3 text-center font-bold text-destructive">
          {error ?? t(rec.state === "denied" ? "errors.micDenied" : "errors.unsupported")}
        </p>
      )}
      {rec.state === "recording" ? (
        <Button size="lg" variant="destructive" className="w-full" onClick={stop} data-testid="stop-recording">
          <Square className="size-5 fill-current" aria-hidden />
          {t("stop")}
          <span className="ml-2 inline-flex items-center gap-1 normal-case" aria-live="off">
            <span className="size-2.5 animate-pulse rounded-full bg-white" aria-hidden />
            {t("seconds", { n: rec.seconds })}
          </span>
        </Button>
      ) : rec.state === "stopped" && !autoSubmit ? (
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <Button size="lg" variant="outline" onClick={() => rec.reset()} disabled={busy} aria-label={t("reRecord")}>
            <RotateCcw className="size-5" aria-hidden />
          </Button>
          <Button size="lg" className="w-full" onClick={() => submit(rec.blob)} disabled={busy} data-testid="submit-recording">
            {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {busy ? t("scoring") : (submitLabel ?? t("submit"))}
          </Button>
        </div>
      ) : (
        <Button
          size="lg"
          className={cn("w-full", busy && "opacity-70")}
          onClick={async () => {
            if (await rec.start()) onRecordStart?.();
          }}
          disabled={disabled || busy || rec.state === "requesting"}
          data-testid="start-recording"
        >
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Mic className="size-5" aria-hidden />}
          {busy ? t("scoring") : t("record")}
        </Button>
      )}
    </div>
  );
}
