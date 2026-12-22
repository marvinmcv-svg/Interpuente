"use client";

import { Flag, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { deleteLiveSession, noteSavedTerm, setLineDifficult } from "@/app/actions/captions";
import type { DeckOption } from "@/components/add-to-deck";
import { CaptionLine } from "@/components/captions/caption-line";
import { lookupTerm, TermSheet, type SheetTerm } from "@/components/captions/term-sheet";
import { DrillFrame } from "@/components/drills/drill-frame";
import { Button } from "@/components/ui/button";
import type { LiveLine } from "@/db/schema";
import { glossaryMatchers } from "@/lib/captions/highlight";
import type { GlossaryTerm } from "@/lib/glossary";
import { cn } from "@/lib/utils";

/** Re-read a saved session, mark difficult lines, look up and save terms. */
export function SessionReview({
  sessionId,
  when,
  lines: initial,
  saved: initialSaved,
  glossary,
  decks,
}: {
  sessionId: string;
  when: string;
  lines: LiveLine[];
  saved: { id: string; english: string; spanish: string }[];
  glossary: GlossaryTerm[];
  decks: DeckOption[];
}) {
  const t = useTranslations("captions");
  const [lines, setLines] = useState(initial);
  const [onlyDifficult, setOnlyDifficult] = useState(false);
  const [saved, setSaved] = useState(initialSaved);
  const [sheet, setSheet] = useState<{ word: string; term: SheetTerm | null } | null>(null);
  const [, start] = useTransition();
  const matchers = useMemo(() => glossaryMatchers(glossary), [glossary]);
  const difficultCount = lines.filter((l) => l.difficult).length;

  const toggle = (index: number) => {
    const difficult = !lines[index]!.difficult;
    setLines((ls) => ls.map((l, i) => (i === index ? { ...l, difficult } : l)));
    start(async () => {
      const res = await setLineDifficult({ sessionId, index, difficult }).catch(() => ({ ok: false as const }));
      if (!res.ok) setLines((ls) => ls.map((l, i) => (i === index ? { ...l, difficult: !difficult } : l)));
    });
  };

  return (
    <DrillFrame title={t("reviewTitle")} mic closeHref="/captions/sessions" wide>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black">{t("reviewTitle")}</h1>
            <p className="text-sm font-semibold text-muted-foreground">{when}</p>
          </div>
          <form action={deleteLiveSession}>
            <input type="hidden" name="id" value={sessionId} />
            <Button type="submit" variant="outline" size="sm">
              <Trash2 className="size-4" aria-hidden /> {t("delete")}
            </Button>
          </form>
        </div>

        {saved.length > 0 && (
          <section className="tile flex flex-col gap-2 p-4" aria-labelledby="saved-title" data-testid="saved-terms">
            <h2 id="saved-title" className="text-sm font-black uppercase tracking-wide text-muted-foreground">{t("savedTerms")}</h2>
            <ul className="flex flex-wrap gap-2">
              {saved.map((s) => (
                <li key={s.id} className="rounded-xl bg-primary-soft px-3 py-1 font-bold text-primary-shadow dark:text-primary">
                  {s.english} · {s.spanish}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex items-center gap-2" role="group" aria-label={t("filter")}>
          <Button size="sm" variant={onlyDifficult ? "outline" : "secondary"} aria-pressed={!onlyDifficult} onClick={() => setOnlyDifficult(false)}>
            {t("allLines", { count: lines.length })}
          </Button>
          <Button size="sm" variant={onlyDifficult ? "secondary" : "outline"} aria-pressed={onlyDifficult} onClick={() => setOnlyDifficult(true)}>
            {t("difficultLines", { count: difficultCount })}
          </Button>
        </div>

        {lines.length === 0 ? (
          <p className="tile p-6 text-center font-semibold text-muted-foreground">{t("emptySession")}</p>
        ) : (
          <div className="flex flex-col gap-3" data-testid="review-lines">
            {lines.map((line, i) =>
              onlyDifficult && !line.difficult ? null : (
                <CaptionLine
                  key={i}
                  line={line}
                  matchers={matchers}
                  onWord={(word, termId) => setSheet({ word, term: lookupTerm(glossary, word, termId) })}
                  actions={
                    <button
                      type="button"
                      onClick={() => toggle(i)}
                      aria-pressed={!!line.difficult}
                      aria-label={line.difficult ? t("unmarkDifficult") : t("markDifficult")}
                      data-testid="mark-difficult"
                      className={cn(
                        "rounded-lg p-1.5 outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                        line.difficult ? "bg-streak/20 text-streak-text" : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <Flag className={cn("size-5", line.difficult && "fill-streak")} aria-hidden />
                    </button>
                  }
                />
              ),
            )}
          </div>
        )}
      </div>
      {sheet && (
        <TermSheet
          word={sheet.word}
          term={sheet.term}
          decks={decks}
          onClose={() => setSheet(null)}
          onAdded={(termId) => {
            void noteSavedTerm({ sessionId, termId });
            const g = glossary.find((x) => x.id === termId);
            if (g && !saved.some((s) => s.id === termId)) setSaved((s) => [...s, { id: g.id, english: g.english, spanish: g.spanish }]);
          }}
        />
      )}
    </DrillFrame>
  );
}
