"use client";

import { Loader2, ScanSearch } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { errorKey, submitNotesReview } from "@/components/drills/submit";
import { Button } from "@/components/ui/button";
import type { Stroke } from "@/db/schema";
import type { NotesReviewResult } from "@/lib/drills/types";
import type { PageStyle } from "@/lib/notes/pad-schema";
import { NotesReviewView } from "./notes-review-view";
import { pageToBlob } from "./render";

/** Renders the pad's pages to images and runs the notes check against the item's audio. */
export function CheckPadButton({
  item,
  strokes,
  pageCount,
  pageStyle,
}: {
  item: string;
  strokes: Stroke[];
  pageCount: number;
  pageStyle: PageStyle;
}) {
  const t = useTranslations("notesCheck");
  const td = useTranslations("drills");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NotesReviewResult | null>(null);

  if (result) return <NotesReviewView result={result} />;
  const used = [...new Set(strokes.filter((s) => s.erasedAt === undefined).map((s) => s.page))].sort().slice(0, 4);
  if (used.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="secondary"
        disabled={busy}
        data-testid="check-notes"
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const images = await Promise.all(used.filter((p) => p < pageCount).map((p) => pageToBlob(strokes, p, pageStyle)));
            setResult(await submitNotesReview({ images, item, source: "pad" }));
          } catch (err) {
            setError(td(`errors.${errorKey(err)}`));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ScanSearch className="size-5" aria-hidden />}
        {busy ? t("checking") : t("checkMyNotes")}
      </Button>
      {error && (
        <p role="alert" className="text-sm font-bold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
