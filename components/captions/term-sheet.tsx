"use client";

import { BookOpen, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { AddToDeck, type DeckOption } from "@/components/add-to-deck";
import { Badge } from "@/components/ui/badge";
import { findLoose, looseNormalize } from "@/lib/drills/text";

export type SheetTerm = {
  id: string;
  english: string;
  spanish: string;
  definition: string | null;
  isFalseCognate: boolean;
  isAbbreviation: boolean;
  variants?: { es?: string[]; en?: string[] } | null;
};

/** Finds a glossary entry for a tapped word (exact form first, then a term containing the word). */
export function lookupTerm(terms: SheetTerm[], word: string, termId: string | null): SheetTerm | null {
  if (termId) return terms.find((t) => t.id === termId) ?? null;
  const w = looseNormalize(word);
  if (!w) return null;
  const forms = (t: SheetTerm) => [t.english, t.spanish, ...(t.variants?.es ?? []), ...(t.variants?.en ?? [])];
  return (
    terms.find((t) => forms(t).some((f) => looseNormalize(f) === w)) ??
    (w.length >= 4 ? terms.find((t) => forms(t).some((f) => findLoose(f, word))) : undefined) ??
    null
  );
}

/** Bottom sheet (dialog) with the glossary entry for a tapped word and "Add to deck". */
export function TermSheet({
  word,
  term,
  decks,
  onClose,
  onAdded,
}: {
  word: string;
  term: SheetTerm | null;
  decks: DeckOption[];
  onClose: () => void;
  onAdded: (termId: string) => void;
}) {
  const t = useTranslations("captions");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="term-sheet-title"
      data-testid="term-sheet"
      className="m-0 mt-auto w-full max-w-none rounded-t-3xl border-2 border-border bg-card p-0 text-foreground backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="flex flex-col gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3">
          <h2 id="term-sheet-title" className="text-2xl font-black">
            {term ? `${term.english} · ${term.spanish}` : word}
          </h2>
          <button type="button" onClick={onClose} aria-label={t("close")} className="rounded-xl p-1 text-muted-foreground hover:bg-muted">
            <X className="size-6" aria-hidden />
          </button>
        </div>
        {term ? (
          <>
            <div className="flex flex-wrap gap-2">
              {term.isFalseCognate && <Badge variant="warning">{t("falseCognate")}</Badge>}
              {term.isAbbreviation && <Badge variant="secondary">{t("abbreviation")}</Badge>}
            </div>
            {term.definition && <p className="font-semibold text-muted-foreground">{term.definition}</p>}
            <div className="flex justify-end">
              <AddToDeck termId={term.id} termLabel={term.english} decks={decks} size="default" onAdded={() => onAdded(term.id)} />
            </div>
          </>
        ) : (
          <p className="flex items-center gap-2 font-semibold text-muted-foreground">
            <BookOpen className="size-5" aria-hidden /> {t("notInGlossary")}
          </p>
        )}
      </div>
    </dialog>
  );
}
