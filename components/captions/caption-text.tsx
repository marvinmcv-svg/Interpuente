"use client";

import { useTranslations } from "next-intl";
import { highlight, splitHighlights, type GlossaryMatcher, type HighlightKind } from "@/lib/captions/highlight";
import { cn } from "@/lib/utils";

export const KIND_CLASS: Record<HighlightKind, string> = {
  number: "bg-xp/30 text-inherit",
  dose: "bg-destructive-soft text-destructive",
  time: "bg-secondary-soft text-secondary-shadow dark:text-secondary",
  date: "bg-secondary-soft text-secondary-shadow dark:text-secondary",
  drug: "bg-[#f3e8ff] text-[#7c3aed] dark:bg-[#2e1f45] dark:text-[#c4a5ff]",
  body: "bg-primary-soft text-primary-shadow dark:text-primary",
  term: "underline decoration-secondary decoration-2 underline-offset-4",
};

/**
 * A caption with numbers, doses, dates, times, drugs, body parts and glossary
 * terms highlighted. Highlights are buttons; any other word can be tapped too.
 */
export function CaptionText({
  text,
  lang,
  matchers,
  onWord,
  className,
}: {
  text: string;
  lang: "en" | "es";
  matchers: GlossaryMatcher[];
  onWord: (word: string, termId: string | null) => void;
  className?: string;
}) {
  const t = useTranslations("captions.kinds");
  const parts = splitHighlights(text, highlight(text, matchers));
  return (
    <p
      lang={lang}
      className={cn("leading-relaxed", className)}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        const word = el.dataset.word;
        if (word) onWord(word, null);
      }}
    >
      {parts.map((p, i) =>
        p.h ? (
          <button
            key={i}
            type="button"
            data-kind={p.h.kind}
            data-term={p.h.termId}
            aria-label={`${p.text} (${t(p.h.kind)})`}
            onClick={(e) => {
              e.stopPropagation();
              onWord(p.text, p.h!.termId ?? null);
            }}
            className={cn(
              "rounded px-0.5 font-[inherit] outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
              KIND_CLASS[p.h.kind],
            )}
          >
            {p.text}
          </button>
        ) : (
          <span key={i}>
            {p.text.split(/(\s+)/).map((w, j) =>
              /^[\p{L}\p{N}][\p{L}\p{N}'-]*/u.test(w) ? (
                <span key={j} data-word={w.replace(/[^\p{L}\p{N}'-]+$/u, "")} className="cursor-pointer rounded hover:bg-muted">
                  {w}
                </span>
              ) : (
                w
              ),
            )}
          </span>
        ),
      )}
    </p>
  );
}
