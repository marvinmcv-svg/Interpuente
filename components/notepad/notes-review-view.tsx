"use client";

import { CheckCircle2, CircleHelp, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { ScoreBadge } from "@/components/drills/attempt-result";
import { Badge } from "@/components/ui/badge";
import type { NotesReviewResult } from "@/lib/drills/types";
import { cn } from "@/lib/utils";

const ICON = { captured: CheckCircle2, missed: XCircle, unclear: CircleHelp } as const;
const TONE = { captured: "text-primary", missed: "text-destructive", unclear: "text-streak-text" } as const;

/** Results of the notes check: numbers, negations and links found or missed. */
export function NotesReviewView({ result }: { result: NotesReviewResult }) {
  const t = useTranslations("notesCheck");
  return (
    <section className="flex flex-col gap-4" data-testid="notes-review" aria-live="polite">
      {result.score !== null && <ScoreBadge score={result.score} xp={result.xp} />}
      <p className="font-semibold">{result.summary}</p>
      {result.flags.length === 0 ? (
        <p className="font-semibold text-muted-foreground">{t("nothingToCheck")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {result.flags.map((f, i) => {
            const Icon = ICON[f.status];
            return (
              <li key={i} className="tile flex items-start gap-3 p-3">
                <Icon className={cn("mt-0.5 size-5 shrink-0", TONE[f.status])} aria-hidden />
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{t(`categories.${f.category}`)}</Badge>
                    <span className={cn("text-sm font-black", TONE[f.status])}>{t(`status.${f.status}`)}</span>
                    <span className="font-bold">“{f.source_span}”</span>
                  </div>
                  <p className="text-sm font-semibold text-muted-foreground">{f.note}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
