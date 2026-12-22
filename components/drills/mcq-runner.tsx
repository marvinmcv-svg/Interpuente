"use client";

import { CheckCircle2, Dumbbell, PartyPopper, Sparkles, XCircle } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DrillFrame } from "./drill-frame";

export type McqOption = { value: string; label: string; lang?: string };
export type McqQuestion = { id: string; prompt: React.ReactNode; options: McqOption[] };
export type McqFeedback = { correct: boolean; correctValue: string; explanation?: string | null; xp?: number };

/**
 * One question at a time, Duolingo-style: pick a tile, press Check, see
 * feedback in a coloured panel, Continue. In "silent" mode (checkpoints)
 * there is no per-question feedback; answers are submitted at the end.
 */
export function McqRunner({
  title,
  questions,
  check,
  mode = "feedback",
  onFinish,
  finishLabel,
  closeHref = "/practice",
  renderDone,
}: {
  title: string;
  questions: McqQuestion[];
  check?: (q: McqQuestion, value: string) => Promise<McqFeedback | null>;
  mode?: "feedback" | "silent";
  onFinish?: (answers: { id: string; value: string }[]) => Promise<void> | void;
  finishLabel?: string;
  closeHref?: string;
  renderDone?: (stats: { correct: number; total: number; xp: number }) => React.ReactNode;
}) {
  const t = useTranslations("drills");
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<McqFeedback | null>(null);
  const [answers, setAnswers] = useState<{ id: string; value: string }[]>([]);
  const [correct, setCorrect] = useState(0);
  const [xp, setXp] = useState(0);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const q = questions[index];

  if (questions.length === 0) {
    return (
      <DrillFrame title={title} mic={false} closeHref={closeHref}>
        <EmptyState icon={Dumbbell} title={t("noContent")} body={t("noContentBody")} className="my-10" />
      </DrillFrame>
    );
  }

  if (done || !q) {
    return (
      <DrillFrame title={title} progress={1} mic={false} closeHref={closeHref}>
        {renderDone ? (
          renderDone({ correct, total: questions.length, xp })
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="drill-complete">
            <PartyPopper className="size-20 text-xp" aria-hidden />
            <h2 className="text-3xl font-black text-primary">{t("doneTitle")}</h2>
            <p className="text-lg font-bold">{t("doneScore", { correct, total: questions.length })}</p>
            {xp > 0 && (
              <p className="inline-flex items-center gap-1 rounded-2xl bg-xp px-3 py-1.5 font-black text-[#4b3800]">
                <Sparkles className="size-4" aria-hidden /> {t("result.xp", { xp })}
              </p>
            )}
            <Link href={closeHref} className={cn(buttonVariants({ size: "lg" }), "w-full max-w-sm")}>
              {t("continue")}
            </Link>
          </div>
        )}
      </DrillFrame>
    );
  }

  const next = () => {
    setFeedback(null);
    setChoice(null);
    if (index + 1 >= questions.length) setDone(true);
    else setIndex((i) => i + 1);
  };

  const submit = () => {
    if (choice === null) return;
    setError(false);
    const all = [...answers, { id: q.id, value: choice }];
    if (mode === "silent" || !check) {
      setAnswers(all);
      if (index + 1 >= questions.length) {
        start(async () => {
          try {
            await onFinish?.(all);
            setDone(true);
          } catch {
            setError(true);
          }
        });
      } else next();
      return;
    }
    start(async () => {
      const fb = await check(q, choice).catch(() => null);
      if (!fb) {
        setError(true);
        return;
      }
      setAnswers(all);
      setFeedback(fb);
      if (fb.correct) setCorrect((n) => n + 1);
      setXp((n) => n + (fb.xp ?? 0));
    });
  };

  const isLast = index + 1 >= questions.length;
  return (
    <DrillFrame title={title} progress={index / questions.length} mic={false} closeHref={closeHref}>
      <section className="flex flex-1 flex-col gap-5 py-6">
        <div aria-live="polite">{q.prompt}</div>
        <div role="radiogroup" aria-label={t("chooseAnswer")} className="flex flex-col gap-3">
          {q.options.map((o, i) => {
            const selected = choice === o.value;
            const isRight = feedback && o.value === feedback.correctValue;
            const isWrong = feedback && selected && !feedback.correct;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!!feedback || pending}
                onClick={() => setChoice(o.value)}
                lang={o.lang}
                data-testid={`option-${i}`}
                className={cn(
                  "press flex items-center gap-3 rounded-2xl border-2 p-4 text-left font-bold outline-none [--press-shadow:var(--border)] focus-visible:ring-4 focus-visible:ring-ring/40",
                  selected ? "border-secondary bg-secondary-soft [--press-shadow:var(--secondary)]" : "border-border bg-card hover:bg-muted",
                  isRight && "border-primary bg-primary-soft [--press-shadow:var(--primary)]",
                  isWrong && "border-destructive bg-destructive-soft [--press-shadow:var(--destructive)]",
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-border text-sm font-black text-muted-foreground">
                  {i + 1}
                </span>
                <span>{o.label}</span>
              </button>
            );
          })}
        </div>
      </section>
      <div
        className={cn(
          "sticky bottom-0 -mx-4 mt-auto border-t-2 border-border px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4",
          feedback ? (feedback.correct ? "bg-primary-soft" : "bg-destructive-soft") : "bg-background",
        )}
      >
        {error && (
          <p role="alert" className="mb-3 text-center font-bold text-destructive">
            {t("errors.failed")}
          </p>
        )}
        {feedback ? (
          <div className="flex flex-col gap-3" data-testid="feedback" role="status">
            <p className={cn("flex items-center gap-2 text-xl font-black", feedback.correct ? "text-primary" : "text-destructive")}>
              {feedback.correct ? <CheckCircle2 className="size-7" aria-hidden /> : <XCircle className="size-7" aria-hidden />}
              {feedback.correct ? t("correct") : t("incorrect")}
            </p>
            {feedback.explanation && <p className="font-semibold">{feedback.explanation}</p>}
            <Button size="lg" variant={feedback.correct ? "default" : "destructive"} onClick={next} autoFocus data-testid="continue">
              {t("continue")}
            </Button>
          </div>
        ) : (
          <Button size="lg" className="w-full" disabled={choice === null || pending} onClick={submit} data-testid="check">
            {mode === "silent" && isLast ? (finishLabel ?? t("finish")) : mode === "silent" ? t("next") : t("check")}
          </Button>
        )}
      </div>
    </DrillFrame>
  );
}
