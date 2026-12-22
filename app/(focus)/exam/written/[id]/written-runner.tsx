"use client";

import { ChevronLeft, ChevronRight, Grid3x3, Loader2, Timer, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { submitWrittenMock } from "@/app/actions/exam";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Question = { id: string; question: string; options: string[] };
type Answers = Record<string, number | null>;

function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * The written mock: one question at a time, free navigation, a question map,
 * and a countdown that submits automatically when time runs out. Answers are
 * kept in localStorage so a reload does not lose them.
 */
export function WrittenRunner({ id, questions, deadline }: { id: string; questions: Question[]; deadline: string }) {
  const t = useTranslations("exam.runner");
  const router = useRouter();
  const storageKey = `interpuente.written.${id}`;
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<"open" | "submitting" | "error">("open");
  const [timeUp, setTimeUp] = useState(false);
  const end = new Date(deadline).getTime();
  const [left, setLeft] = useState(() => end - Date.now());
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submitted = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}") as Answers;
      if (saved && typeof saved === "object") setAnswers(saved);
    } catch {
      /* ignore */
    }
  }, [storageKey]);

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    setStatus("submitting");
    const res = await submitWrittenMock({ id, answers: answersRef.current }).catch(() => ({ ok: false as const, error: "invalid" as const }));
    if (res.ok || res.error === "finished") {
      localStorage.removeItem(storageKey);
      router.refresh();
    } else {
      submitted.current = false;
      setStatus("error");
    }
  }, [id, router, storageKey]);

  useEffect(() => {
    const tick = () => {
      const ms = end - Date.now();
      setLeft(ms);
      if (ms <= 0 && !submitted.current) {
        setTimeUp(true);
        void submit();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [end, submit]);

  const choose = (qid: string, choice: number) => {
    const next = { ...answersRef.current, [qid]: choice };
    setAnswers(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const q = questions[index]!;
  const answered = questions.filter((x) => answers[x.id] !== undefined && answers[x.id] !== null).length;
  const unanswered = questions.length - answered;
  const low = left < 5 * 60_000;

  if (status === "submitting") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center" role="status">
        <Loader2 className="size-10 animate-spin text-muted-foreground" aria-hidden />
        <p className="text-lg font-black">{timeUp ? t("timeUp") : t("grading")}</p>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-4">
      <div className="flex items-center gap-3">
        <Link
          href="/exam"
          aria-label={t("leave")}
          className="rounded-xl p-2 text-muted-foreground outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
        >
          <X className="size-7" aria-hidden />
        </Link>
        <span
          role="timer"
          aria-label={t("timeLeft", { time: clock(left) })}
          data-testid="exam-timer"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-lg font-black tabular-nums",
            low ? "bg-destructive-soft text-destructive" : "bg-muted",
          )}
        >
          <Timer className="size-5" aria-hidden />
          {clock(left)}
        </span>
        <span className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => setShowMap((s) => !s)} aria-expanded={showMap} data-testid="question-map-toggle">
          <Grid3x3 className="size-4" aria-hidden /> {t("answeredOf", { answered, total: questions.length })}
        </Button>
      </div>

      {showMap && (
        <nav aria-label={t("map")} className="tile mt-3 p-3" data-testid="question-map">
          <ol className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
            {questions.map((x, i) => {
              const done = answers[x.id] !== undefined && answers[x.id] !== null;
              return (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setShowMap(false);
                    }}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={t(done ? "goToAnswered" : "goToUnanswered", { n: i + 1 })}
                    className={cn(
                      "h-9 w-full rounded-lg border-2 text-sm font-black tabular-nums outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                      done ? "border-secondary bg-secondary-soft text-secondary-shadow dark:text-secondary" : "border-border",
                      i === index && "ring-2 ring-foreground",
                    )}
                  >
                    {i + 1}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <section className="flex flex-1 flex-col gap-5 py-6" aria-labelledby="exam-question">
        <p className="text-sm font-black uppercase tracking-wide text-muted-foreground" data-testid="question-number">
          {t("questionOf", { n: index + 1, total: questions.length })}
        </p>
        <h1 id="exam-question" lang="en" className="text-xl font-black leading-snug" data-testid="question-text">
          {q.question}
        </h1>
        <div role="radiogroup" aria-labelledby="exam-question" className="flex flex-col gap-3">
          {q.options.map((opt, i) => {
            const selected = answers[q.id] === i;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={selected}
                lang="en"
                onClick={() => choose(q.id, i)}
                data-testid={`option-${i}`}
                className={cn(
                  "press flex min-h-14 items-center gap-3 rounded-2xl border-2 border-border bg-card px-4 py-3 text-left font-bold outline-none [--press-shadow:var(--border)] focus-visible:ring-4 focus-visible:ring-ring/40",
                  selected && "border-secondary bg-secondary-soft [--press-shadow:var(--secondary)]",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-border text-sm font-black",
                    selected && "border-secondary bg-secondary text-secondary-foreground",
                  )}
                  aria-hidden
                >
                  {String.fromCharCode(65 + i)}
                </span>
                {opt}
              </button>
            );
          })}
        </div>
      </section>

      {status === "error" && (
        <p role="alert" className="mb-3 text-center font-bold text-destructive">
          {t("submitError")}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 mt-auto border-t-2 border-border bg-background px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        {confirming ? (
          <div className="flex flex-col gap-3" role="alertdialog" aria-labelledby="confirm-submit">
            <p id="confirm-submit" className="text-center font-bold">
              {unanswered > 0 ? t("confirmUnanswered", { n: unanswered }) : t("confirmAll")}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button size="lg" variant="outline" onClick={() => setConfirming(false)}>
                {t("keepGoing")}
              </Button>
              <Button size="lg" onClick={() => void submit()} data-testid="confirm-submit">
                {t("submit")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <Button size="lg" variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} aria-label={t("previous")}>
              <ChevronLeft className="size-5" aria-hidden />
            </Button>
            {index + 1 < questions.length ? (
              <Button size="lg" onClick={() => setIndex((i) => i + 1)} data-testid="next-question">
                {t("next")} <ChevronRight className="size-5" aria-hidden />
              </Button>
            ) : (
              <Button size="lg" onClick={() => setConfirming(true)} data-testid="finish-exam">
                {t("finish")}
              </Button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
