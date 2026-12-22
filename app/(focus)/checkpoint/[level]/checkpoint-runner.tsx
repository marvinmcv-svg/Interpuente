"use client";

import { Loader2, PartyPopper, RotateCcw, Trophy } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { submitDrillCheckpoint, submitQuiz, type CheckpointResult } from "@/app/actions/checkpoints";
import type { DeckOption } from "@/components/add-to-deck";
import { McqRunner } from "@/components/drills/mcq-runner";
import { SpeechSequence } from "@/components/drills/speech-sequence";
import { SightTimer, sightSeconds } from "@/components/drills/sight-timer";
import { Button, buttonVariants } from "@/components/ui/button";
import type { QuizQuestion } from "@/lib/checkpoints";
import type { AttemptResult } from "@/lib/drills/types";
import type { ScenarioSummary } from "@/lib/drills/scenarios";
import { cn } from "@/lib/utils";

function Outcome({ level, result }: { level: number; result: CheckpointResult | null }) {
  const t = useTranslations("checkpoint");
  if (!result) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Loader2 className="size-10 animate-spin text-muted-foreground" aria-label={t("grading")} />
      </div>
    );
  }
  if (!result.ok) {
    return (
      <p role="alert" className="py-16 text-center font-bold text-destructive">
        {t(result.error === "not_current" ? "notYet" : "invalid")}
      </p>
    );
  }
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="checkpoint-result" role="status">
      {result.passed ? <Trophy className="size-20 text-xp" aria-hidden /> : <PartyPopper className="size-20 text-muted-foreground" aria-hidden />}
      <h2 className={cn("text-3xl font-black", result.passed ? "text-primary" : "text-destructive")}>
        {result.passed ? t("passed") : t("failed")}
      </h2>
      <p className="text-lg font-bold">{t("score", { score: result.score, pass: 80 })}</p>
      {result.passed && result.unlocked && <p className="font-bold">{t("unlocked", { level: result.unlocked })}</p>}
      <div className="flex w-full max-w-sm flex-col gap-3">
        {!result.passed && (
          <a href={`/checkpoint/${level}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
            <RotateCcw className="size-4" aria-hidden /> {t("retry")}
          </a>
        )}
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          {t("backHome")}
        </Link>
      </div>
    </div>
  );
}

export function QuizCheckpoint({ level, questions, locale }: { level: number; questions: QuizQuestion[]; locale: "en" | "es" }) {
  const t = useTranslations("checkpoint");
  const [result, setResult] = useState<CheckpointResult | null>(null);
  const kinds = new Map(questions.map((q) => [q.id, q.kind]));
  return (
    <McqRunner
      title={t("title", { level })}
      mode="silent"
      closeHref={`/levels/${level}`}
      finishLabel={t("submit")}
      questions={questions.map((q) => ({
        id: q.id,
        prompt: (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-black uppercase tracking-wide text-secondary">{t(`prompts.${q.kind}`)}</p>
            <p className="text-2xl font-black leading-snug">
              {q.kind === "ethics" ? q.situation[locale] : q.kind === "false-friend" ? q.sentence : q.prompt}
            </p>
          </div>
        ),
        options: q.options.map((o) => ({ value: o.value, label: typeof o.label === "string" ? o.label : o.label[locale] })),
      }))}
      onFinish={async (answers) => {
        const res = await submitQuiz({ level, answers: answers.map((a) => ({ kind: kinds.get(a.id)!, id: a.id, choice: a.value })) });
        setResult(res);
      }}
      renderDone={() => <Outcome level={level} result={result} />}
    />
  );
}

function DrillOutcome({ level, results }: { level: number; results: AttemptResult[] }) {
  const [result, setResult] = useState<CheckpointResult | null>(null);
  const [failed, setFailed] = useState(false);
  const t = useTranslations("errors");
  const send = useCallback(() => {
    setFailed(false);
    submitDrillCheckpoint({ level, attemptIds: results.map((r) => r.attemptId) }).then(setResult, () => setFailed(true));
  }, [level, results]);
  useEffect(send, [send]);
  if (failed) {
    return (
      <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-5 py-16 text-center">
        <p className="text-lg font-bold">{t("generic")}</p>
        <Button size="lg" onClick={send}>
          <RotateCcw aria-hidden /> {t("retry")}
        </Button>
      </div>
    );
  }
  return <Outcome level={level} result={result} />;
}

export function DrillCheckpoint({
  level,
  kind,
  scenarios,
  decks,
}: {
  level: number;
  kind: "sight" | "dialogue";
  scenarios: ScenarioSummary[];
  decks: DeckOption[];
}) {
  const t = useTranslations("checkpoint");
  const td = useTranslations("drills");
  const steps =
    kind === "sight"
      ? scenarios.map((f) => {
          const body = f.lines.map((l) => l.text).join("\n");
          return {
            item: `scenario:${f.id}:all`,
            mode: "interpret" as const,
            instruction: td("sight.instruction", { title: f.title }),
            text: { body, lang: f.lines[0]?.language ?? ("en" as const) },
            header: <SightTimer seconds={sightSeconds(body)} />,
          };
        })
      : scenarios[0]!.lines.map((line, i) => ({
          item: `scenario:${scenarios[0]!.id}:${i}`,
          mode: "interpret" as const,
          instruction: td(line.language === "en" ? "interpretIntoEs" : "interpretIntoEn", { speaker: line.speaker }),
          audio: { caption: line.text, lang: line.language },
          pad: true,
        }));
  return (
    <SpeechSequence
      title={t("title", { level })}
      drill={kind === "sight" ? "sight-translation" : "record-replay"}
      decks={decks}
      closeHref={`/levels/${level}`}
      steps={steps}
      intro={<p className="mt-4 rounded-2xl bg-secondary-soft p-3 text-center font-bold">{t(`intro.${kind}`, { pass: 80 })}</p>}
      renderDone={(results) => <DrillOutcome level={level} results={results} />}
    />
  );
}
