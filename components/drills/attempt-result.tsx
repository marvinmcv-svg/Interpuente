"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { AddToDeck, type DeckOption } from "@/components/add-to-deck";
import { Badge } from "@/components/ui/badge";
import type { DrillError } from "@/db/schema";
import { markSpans } from "@/lib/drills/text";
import type { AttemptResult } from "@/lib/drills/types";
import { cn } from "@/lib/utils";

const MARK_CLASS: Record<string, string> = {
  omission: "bg-destructive-soft text-destructive decoration-destructive underline decoration-2 underline-offset-4",
  substitution: "bg-streak/20 text-[#9a5a00] dark:text-streak underline decoration-wavy decoration-streak underline-offset-4",
  addition: "bg-secondary-soft text-secondary-shadow dark:text-secondary underline decoration-dotted underline-offset-4",
  register: "bg-[#f3e8ff] text-[#7c3aed] dark:bg-[#2e1f45] dark:text-[#c4a5ff]",
};

export const ERROR_BADGE: Record<DrillError["type"], "destructive" | "warning" | "secondary" | "outline"> = {
  omission: "destructive",
  substitution: "warning",
  addition: "secondary",
  register: "outline",
};

function Marked({ text, spans, lang }: { text: string; spans: { text: string; kind: string }[]; lang: string }) {
  if (!text) return <p className="italic text-muted-foreground">—</p>;
  return (
    <p lang={lang} className="whitespace-pre-line text-lg font-semibold leading-relaxed">
      {markSpans(text, spans).map((p, i) =>
        p.kind ? (
          <mark key={i} className={cn("rounded px-0.5", MARK_CLASS[p.kind])} data-error={p.kind}>
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </p>
  );
}

export function ScoreBadge({ score, xp }: { score: number; xp: number }) {
  const t = useTranslations("drills.result");
  const tone = score >= 80 ? "text-primary" : score >= 60 ? "text-streak" : "text-destructive";
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className={cn("text-2xl font-black", tone)}>
          {score >= 80 ? t("great") : score >= 60 ? t("good") : t("keepGoing")}
        </p>
        <p className="text-sm font-bold text-muted-foreground">
          {t("score")}: <span data-testid="attempt-score">{score}</span>/100
        </p>
      </div>
      <span className="inline-flex items-center gap-1 rounded-2xl bg-xp px-3 py-1.5 text-sm font-black text-[#4b3800]">
        <Sparkles className="size-4" aria-hidden /> {t("xp", { xp })}
      </span>
    </div>
  );
}

/** Side-by-side comparison with omissions, additions, substitutions and register errors highlighted. */
export function AttemptResultView({ result, decks }: { result: AttemptResult; decks: DeckOption[] }) {
  const t = useTranslations("drills");
  const expectedSpans = result.errors
    .filter((e) => e.type !== "addition")
    .map((e) => ({ text: e.source_span, kind: e.type }));
  const saidSpans = result.errors
    .filter((e) => e.type !== "omission")
    .map((e) => ({ text: e.learner_span, kind: e.type }));
  return (
    <section className="flex flex-col gap-4" aria-live="polite" data-testid="attempt-result">
      <ScoreBadge score={result.score} xp={result.xp} />
      <div className="grid gap-3 md:grid-cols-2">
        <div className="tile p-4">
          <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-muted-foreground">{t("result.expected")}</h3>
          <Marked text={result.expected} spans={expectedSpans} lang={result.expectedLang} />
        </div>
        <div className="tile p-4">
          <h3 className="mb-2 text-xs font-black uppercase tracking-wide text-muted-foreground">{t("result.youSaid")}</h3>
          <Marked text={result.transcript} spans={saidSpans} lang={result.expectedLang} />
        </div>
      </div>
      {result.expected !== result.source && (
        <details className="tile p-4">
          <summary className="cursor-pointer text-xs font-black uppercase tracking-wide text-muted-foreground">
            {t("result.source")}
          </summary>
          <p lang={result.sourceLang} className="mt-2 whitespace-pre-line font-semibold">
            {result.source}
          </p>
        </details>
      )}
      <div>
        <h3 className="mb-2 text-sm font-black">{t("result.errorsTitle")}</h3>
        {result.errors.length === 0 ? (
          <p className="font-semibold text-muted-foreground">{t("result.noErrors")}</p>
        ) : (
          <ul className="flex flex-col gap-2" data-testid="error-list">
            {result.errors.map((e, i) => (
              <li key={i} className="tile flex flex-col gap-1 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={ERROR_BADGE[e.type]}>{t(`errorTypes.${e.type}`)}</Badge>
                  {e.source_span && <span className="font-bold line-through decoration-destructive/60">{e.source_span}</span>}
                  {e.learner_span && <span className="font-bold">→ {e.learner_span}</span>}
                </div>
                <p className="text-sm font-semibold text-muted-foreground">{e.note}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      {result.recordingUrl && (
        <div>
          <h3 className="mb-2 text-sm font-black">{t("result.yourRecording")}</h3>
          <audio controls src={result.recordingUrl} className="w-full" />
        </div>
      )}
      {result.weakTerms.length > 0 && (
        <p className="rounded-2xl bg-primary-soft p-3 text-sm font-bold text-primary-shadow dark:text-primary" role="status">
          {t("result.addedToDeck", { terms: result.weakTerms.map((w) => w.english).join(", ") })}
        </p>
      )}
      {result.sourceTerms.length > 0 && decks.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-black">{t("result.addTerms")}</h3>
          <ul className="flex flex-col gap-2">
            {result.sourceTerms.map((term) => (
              <li key={term.id} className="flex items-center justify-between gap-3">
                <span className="font-bold">
                  {term.english} <span className="text-secondary">· {term.spanish}</span>
                </span>
                <AddToDeck termId={term.id} termLabel={term.english} decks={decks} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
