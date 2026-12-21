"use client";

import { Camera, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DrillFrame } from "@/components/drills/drill-frame";
import { PlayButton } from "@/components/drills/play-button";
import { errorKey, submitNotesReview } from "@/components/drills/submit";
import { NotesReviewView } from "@/components/notepad/notes-review-view";
import { Button } from "@/components/ui/button";
import type { NotesReviewResult } from "@/lib/drills/types";
import { cn } from "@/lib/utils";

type Segment = { id: string; language: "en" | "es"; text: string; seconds: number };

/** Shrinks a photo to at most 1600 px on its long side, as JPEG, before upload. */
async function downscale(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.85));
}

/** Take notes on paper while listening, photograph them, and get missed numbers, negatives and links flagged. */
export function PhotoReview({ segments }: { segments: Segment[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  const [segment, setSegment] = useState(segments[0]!);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NotesReviewResult | null>(null);

  return (
    <DrillFrame title={tn("photo-review")} mic={false} closeHref="/notes">
      <div className="flex flex-1 flex-col gap-6 py-6">
        {result ? (
          <>
            <NotesReviewView result={result} />
            <Button
              size="lg"
              onClick={() => {
                setResult(null);
                setFiles([]);
              }}
            >
              {t("tryAnother")}
            </Button>
          </>
        ) : (
          <>
            <h1 className="text-center text-xl font-black">{t("photo.instruction")}</h1>
            <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={t("photo.choose")}>
              {segments.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={segment.id === s.id}
                  onClick={() => setSegment(s)}
                  className={cn(
                    "rounded-xl border-2 px-3 py-1.5 text-sm font-black outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                    segment.id === s.id ? "border-secondary bg-secondary-soft" : "border-border",
                  )}
                >
                  {t("photo.seconds", { seconds: s.seconds })}
                </button>
              ))}
            </div>
            <PlayButton key={segment.id} item={`content:growing:${segment.id}`} caption={segment.text} lang={segment.language} />
            <label className="tile flex cursor-pointer flex-col items-center gap-2 p-6 text-center font-bold outline-none focus-within:ring-4 focus-within:ring-ring/40">
              <Camera className="size-10 text-secondary" aria-hidden />
              <span>{files.length ? t("photo.selected", { count: files.length }) : t("photo.upload")}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                multiple
                className="sr-only"
                data-testid="photo-input"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 4))}
              />
            </label>
            <p className="text-center text-xs font-semibold text-muted-foreground">{t("photo.privacy")}</p>
            {error && (
              <p role="alert" className="text-center font-bold text-destructive">
                {error}
              </p>
            )}
            <Button
              size="lg"
              disabled={!files.length || busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  const images = await Promise.all(files.map(downscale));
                  setResult(await submitNotesReview({ images, item: `content:growing:${segment.id}`, source: "photo" }));
                } catch (err) {
                  setError(t(`errors.${errorKey(err)}`));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
              {busy ? t("photo.checking") : t("photo.check")}
            </Button>
          </>
        )}
      </div>
    </DrillFrame>
  );
}
