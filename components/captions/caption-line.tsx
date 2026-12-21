"use client";

import { useTranslations } from "next-intl";
import type { LiveLine } from "@/db/schema";
import type { GlossaryMatcher } from "@/lib/captions/highlight";
import { cn } from "@/lib/utils";
import { CaptionText } from "./caption-text";

/** One caption: phone = stacked card, laptop = two columns (original | translation). */
export function CaptionLine({
  line,
  matchers,
  onWord,
  actions,
  className,
}: {
  line: LiveLine;
  matchers: GlossaryMatcher[];
  onWord: (word: string, termId: string | null) => void;
  actions?: React.ReactNode;
  className?: string;
}) {
  const t = useTranslations("captions");
  const other = line.language === "en" ? "es" : "en";
  return (
    <article
      className={cn("tile grid gap-3 p-4 md:grid-cols-2", line.difficult && "border-streak", className)}
      data-testid="caption-line"
      data-lang={line.language}
    >
      <div className="flex flex-col gap-1">
        <span className="text-xs font-black uppercase tracking-wide text-muted-foreground">{t(`lang.${line.language}`)}</span>
        <CaptionText text={line.text} lang={line.language} matchers={matchers} onWord={onWord} className="text-lg font-bold" />
      </div>
      <div className="flex flex-col gap-1 border-t-2 border-border pt-3 md:border-l-2 md:border-t-0 md:pl-4 md:pt-0">
        <span className="flex items-center justify-between text-xs font-black uppercase tracking-wide text-muted-foreground">
          {t(`lang.${other}`)}
          {actions}
        </span>
        <CaptionText
          text={line.translation}
          lang={other}
          matchers={matchers}
          onWord={onWord}
          className="text-lg font-semibold text-secondary-shadow dark:text-secondary"
        />
      </div>
    </article>
  );
}
