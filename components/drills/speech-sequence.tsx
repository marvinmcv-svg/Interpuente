"use client";

import { Dumbbell, PartyPopper, Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { DeckOption } from "@/components/add-to-deck";
import { EmptyState } from "@/components/empty-state";
import { buttonVariants } from "@/components/ui/button";
import type { AttemptResult } from "@/lib/drills/types";
import { cn } from "@/lib/utils";
import { DrillFrame } from "./drill-frame";
import { SpeechStep, type SpeechStepProps } from "./speech-step";

export type SpeechStepDef = Omit<SpeechStepProps, "onDone" | "decks" | "drill"> & { id?: string; drill?: string };

/**
 * Runs spoken steps one after another (dialogue lines, segments, forms),
 * then shows the average. `onComplete` lets checkpoints submit the attempt ids.
 */
export function SpeechSequence({
  title,
  drill,
  steps,
  decks,
  closeHref = "/practice",
  onComplete,
  renderDone,
  intro,
}: {
  title: string;
  drill: string;
  steps: SpeechStepDef[];
  decks: DeckOption[];
  closeHref?: string;
  onComplete?: (results: AttemptResult[]) => void;
  renderDone?: (results: AttemptResult[]) => React.ReactNode;
  intro?: React.ReactNode;
}) {
  const t = useTranslations("drills");
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<AttemptResult[]>([]);
  const step = steps[index];
  const wide = steps.some((s) => s.pad);

  if (steps.length === 0) {
    return (
      <DrillFrame title={title} mic={false} closeHref={closeHref}>
        <EmptyState icon={Dumbbell} title={t("noContent")} body={t("noContentBody")} className="my-10" />
      </DrillFrame>
    );
  }

  if (!step) {
    const avg = Math.round(results.reduce((s, r) => s + r.score, 0) / Math.max(1, results.length));
    const xp = results.reduce((s, r) => s + r.xp, 0);
    return (
      <DrillFrame title={title} progress={1} mic closeHref={closeHref}>
        {renderDone ? (
          renderDone(results)
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="drill-complete">
            <PartyPopper className="size-20 text-xp" aria-hidden />
            <h2 className="text-3xl font-black text-primary">{t("doneTitle")}</h2>
            <p className="text-lg font-bold">{t("averageScore", { score: avg })}</p>
            <p className="inline-flex items-center gap-1 rounded-2xl bg-xp px-3 py-1.5 font-black text-[#4b3800]">
              <Sparkles className="size-4" aria-hidden /> {t("result.xp", { xp })}
            </p>
            <Link href={closeHref} className={cn(buttonVariants({ size: "lg" }), "w-full max-w-sm")}>
              {t("continue")}
            </Link>
          </div>
        )}
      </DrillFrame>
    );
  }

  return (
    <DrillFrame title={title} progress={index / steps.length} mic closeHref={closeHref} wide={wide}>
      {index === 0 && results.length === 0 && intro}
      <p className="mt-3 text-center text-xs font-black uppercase tracking-wide text-muted-foreground">
        {t("stepOf", { step: index + 1, total: steps.length })}
      </p>
      <SpeechStep
        key={step.id ?? step.item}
        {...step}
        drill={step.drill ?? drill}
        decks={decks}
        continueLabel={index + 1 < steps.length ? t("next") : t("finish")}
        onDone={(r) => {
          const all = [...results, r];
          setResults(all);
          if (index + 1 >= steps.length) onComplete?.(all);
          setIndex((i) => i + 1);
        }}
      />
    </DrillFrame>
  );
}
