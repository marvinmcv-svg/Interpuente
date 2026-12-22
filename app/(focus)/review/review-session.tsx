"use client";

import { PartyPopper, Target, X, Layers } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { submitReview } from "@/app/actions/review";
import { PlayButton } from "@/components/drills/play-button";
import { FeedbackButton } from "@/components/feedback-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { StudyCard } from "@/lib/flashcards";
import { cn } from "@/lib/utils";

const RATINGS = [
  { value: 1, key: "again", variant: "destructive" },
  { value: 2, key: "hard", variant: "outline" },
  { value: 3, key: "good", variant: "default" },
  { value: 4, key: "easy", variant: "secondary" },
] as const;

function useFormatInterval() {
  const t = useTranslations("review.interval");
  return (ms: number) => {
    const minutes = Math.max(1, Math.round(ms / 60000));
    if (minutes < 60) return t("minutes", { n: minutes });
    const hours = Math.round(minutes / 60);
    if (hours < 24) return t("hours", { n: hours });
    return t("days", { n: Math.round(hours / 24) });
  };
}

function prompt(card: StudyCard) {
  const { term, direction } = card;
  if (direction === "es_en") return { text: term.spanish, lang: "es", answer: term.english, answerLang: "en" };
  if (direction === "abbr") {
    const full = [term.variants?.expansion_en, term.variants?.expansion_es && `· ${term.variants.expansion_es}`]
      .filter(Boolean)
      .join(" ");
    return { text: term.english, lang: "en", answer: full || term.definition || term.spanish, answerLang: "en" };
  }
  return { text: term.english, lang: "en", answer: term.spanish, answerLang: "es" };
}

export function ReviewSession({ cards: initial }: { cards: StudyCard[] }) {
  const t = useTranslations("review");
  const fmt = useFormatInterval();
  const [queue, setQueue] = useState(initial);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [recalled, setRecalled] = useState(0);
  const [requeued, setRequeued] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const total = queue.length;
  const card = queue[index];

  const close = (
    <Link href="/" aria-label={t("close")} className="rounded-xl p-2 text-muted-foreground outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
      <X className="size-7" aria-hidden />
    </Link>
  );

  if (initial.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
        <Layers className="size-16 text-secondary" aria-hidden />
        <h1 className="text-3xl font-black">{t("emptyTitle")}</h1>
        <p className="font-semibold text-muted-foreground">{t("emptyBody")}</p>
        <Link href="/glossary" className={buttonVariants({ size: "lg" })}>
          {t("continue")}
        </Link>
      </main>
    );
  }

  if (!card) {
    const accuracy = reviewed ? Math.round((recalled / reviewed) * 100) : 0;
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-5 text-center" data-testid="session-complete">
        <PartyPopper className="size-20 text-xp" aria-hidden />
        <h1 className="text-3xl font-black text-primary">{t("doneTitle")}</h1>
        <p className="font-bold text-muted-foreground">{t("doneBody", { count: reviewed })}</p>
        <div className="grid w-full max-w-sm grid-cols-2 gap-3">
          <div className="overflow-hidden rounded-2xl border-2 border-secondary">
            <p className="bg-secondary py-1 text-xs font-black uppercase text-secondary-foreground">{t("reviewed")}</p>
            <p className="flex items-center justify-center gap-2 py-3 text-2xl font-black text-secondary">
              <Layers className="size-6" aria-hidden /> {reviewed}
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border-2 border-primary">
            <p className="bg-primary py-1 text-xs font-black uppercase text-primary-foreground">{t("accuracy")}</p>
            <p className="flex items-center justify-center gap-2 py-3 text-2xl font-black text-primary">
              <Target className="size-6" aria-hidden /> {accuracy}%
            </p>
          </div>
        </div>
        <Link href="/" className={cn(buttonVariants({ size: "lg" }), "w-full max-w-sm")}>
          {t("continue")}
        </Link>
      </main>
    );
  }

  const p = prompt(card);
  const instruction =
    card.direction === "abbr"
      ? t("expandAbbr")
      : card.direction === "es_en"
        ? t("translateToEn")
        : card.direction === "audio"
          ? t("listenAndSay")
          : t("translateToEs");

  const rate = (value: number) => {
    setError(false);
    start(async () => {
      const res = await submitReview({ termId: card.termId, direction: card.direction, rating: value }).catch(() => ({ ok: false as const }));
      if (!res.ok) {
        setError(true);
        return;
      }
      setReviewed((n) => n + 1);
      if (value >= 2) setRecalled((n) => n + 1);
      const key = `${card.termId}:${card.direction}`;
      // A card marked "Again" comes back once at the end of this session.
      if (value === 1 && !requeued.has(key)) {
        setRequeued(new Set(requeued).add(key));
        setQueue((q) => [...q, { ...card, isNew: false }]);
      }
      setRevealed(false);
      setIndex((i) => i + 1);
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-4">
      <div className="flex items-center gap-3">
        {close}
        <div
          role="progressbar"
          aria-label={t("progress", { done: index, total })}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={index}
          className="h-4 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${Math.max(4, (index / total) * 100)}%` }}
          />
        </div>
        <FeedbackButton />
      </div>

      <section className="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center" aria-live="polite">
        <div className="flex items-center gap-2">
          {card.isNew && <Badge variant="secondary">{t("new")}</Badge>}
          {card.term.isFalseCognate && <Badge variant="warning">⚠</Badge>}
        </div>
        <h1 className="text-xl font-black text-muted-foreground">{instruction}</h1>
        {card.direction === "audio" ? (
          <PlayButton key={`${card.termId}:audio:${index}`} item={`term:${card.termId}:en`} caption={p.text} lang="en" />
        ) : (
          <p className="text-4xl font-black sm:text-5xl" lang={p.lang} data-testid="card-prompt">
            {p.text}
          </p>
        )}
        {revealed && (
          <div className="tile w-full max-w-md p-5" data-testid="card-answer">
            <p className="text-3xl font-black text-secondary" lang={p.answerLang}>
              {p.answer}
            </p>
            {card.term.exampleEn && card.direction !== "abbr" && (
              <p className="mt-3 text-sm font-semibold text-muted-foreground" lang={card.direction === "es_en" ? "en" : "es"}>
                “{card.direction === "es_en" ? card.term.exampleEn : card.term.exampleEs}”
              </p>
            )}
          </div>
        )}
      </section>

      <div
        className={cn(
          "sticky bottom-0 -mx-4 border-t-2 border-border px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4",
          revealed ? "bg-secondary-soft" : "bg-background",
        )}
      >
        {error && (
          <p role="alert" className="mb-3 text-center font-bold text-destructive">
            {t("saveError")}
          </p>
        )}
        {!revealed ? (
          <Button size="lg" className="w-full" onClick={() => setRevealed(true)} autoFocus>
            {t("showAnswer")}
          </Button>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-center text-sm font-black uppercase tracking-wide text-secondary-shadow dark:text-secondary">
              {t("howWell")}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {RATINGS.map((r, i) => (
                <Button
                  key={r.value}
                  variant={r.variant}
                  disabled={pending}
                  onClick={() => rate(r.value)}
                  className="h-auto flex-col gap-0 py-2"
                >
                  <span>{t(r.key)}</span>
                  <span className="text-[0.7rem] font-bold normal-case">{fmt(card.intervals[i]!)}</span>
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
