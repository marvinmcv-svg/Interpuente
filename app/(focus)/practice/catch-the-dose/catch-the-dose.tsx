"use client";

import { CheckCircle2, PartyPopper, Sparkles, XCircle } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { checkDose } from "@/app/actions/drills";
import { DrillFrame } from "@/components/drills/drill-frame";
import { PlayButton } from "@/components/drills/play-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DoseField } from "@/content/drills";
import { cn } from "@/lib/utils";

type Item = { id: string; language: "en" | "es"; text: string };
const FIELDS: DoseField[] = ["drug", "dose", "frequency", "route"];
const EMPTY = { drug: "", dose: "", frequency: "", route: "" };

export function CatchTheDose({ items }: { items: Item[] }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<DoseField, string>>(EMPTY);
  const [results, setResults] = useState<Record<DoseField, { correct: boolean; expected: string }> | null>(null);
  const [totals, setTotals] = useState({ right: 0, xp: 0 });
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const item = items[index];

  if (!item) {
    return (
      <DrillFrame title={tn("catch-the-dose")} progress={1} mic={false}>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="drill-complete">
          <PartyPopper className="size-20 text-xp" aria-hidden />
          <h2 className="text-3xl font-black text-primary">{t("doneTitle")}</h2>
          <p className="text-lg font-bold">{t("dose.summary", { right: totals.right, total: items.length * 4 })}</p>
          <p className="inline-flex items-center gap-1 rounded-2xl bg-xp px-3 py-1.5 font-black text-[#4b3800]">
            <Sparkles className="size-4" aria-hidden /> {t("result.xp", { xp: totals.xp })}
          </p>
          <Link href="/practice" className={cn(buttonVariants({ size: "lg" }), "w-full max-w-sm")}>
            {t("continue")}
          </Link>
        </div>
      </DrillFrame>
    );
  }

  const check = () => {
    setError(false);
    start(async () => {
      const res = await checkDose({ itemId: item.id, answers }).catch(() => ({ ok: false as const }));
      if (!res.ok) {
        setError(true);
        return;
      }
      setResults(res.results);
      setTotals((tt) => ({ right: tt.right + FIELDS.filter((f) => res.results[f].correct).length, xp: tt.xp + res.xp }));
    });
  };

  const next = () => {
    setResults(null);
    setAnswers(EMPTY);
    setIndex((i) => i + 1);
  };

  const allRight = results && FIELDS.every((f) => results[f].correct);

  return (
    <DrillFrame title={tn("catch-the-dose")} progress={index / items.length} mic={false}>
      <form
        className="flex flex-1 flex-col gap-6 py-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!results) check();
        }}
      >
        <h1 className="text-center text-xl font-black">{t("dose.prompt")}</h1>
        <PlayButton key={item.id} item={`content:dose:${item.id}`} caption={item.text} lang={item.language} />
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f} className="flex flex-col gap-1.5">
              <Label htmlFor={`dose-${f}`}>{t(`dose.fields.${f}`)}</Label>
              <Input
                id={`dose-${f}`}
                name={f}
                value={answers[f]}
                onChange={(e) => setAnswers((a) => ({ ...a, [f]: e.target.value }))}
                disabled={!!results}
                autoComplete="off"
                autoCapitalize="none"
                aria-invalid={results ? !results[f].correct : undefined}
                className={cn(results && (results[f].correct ? "border-primary" : "border-destructive"))}
              />
              {results && (
                <p className={cn("flex items-center gap-1 text-sm font-bold", results[f].correct ? "text-primary" : "text-destructive")}>
                  {results[f].correct ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}
                  {results[f].correct ? t("correct") : t("dose.expected", { answer: results[f].expected })}
                </p>
              )}
            </div>
          ))}
        </div>
        <div
          className={cn(
            "sticky bottom-0 -mx-4 mt-auto border-t-2 border-border px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4",
            results ? (allRight ? "bg-primary-soft" : "bg-destructive-soft") : "bg-background",
          )}
        >
          {error && (
            <p role="alert" className="mb-3 text-center font-bold text-destructive">
              {t("errors.failed")}
            </p>
          )}
          {results ? (
            <div className="flex flex-col gap-3" role="status" data-testid="feedback">
              <p className="font-semibold" lang={item.language}>
                “{item.text}”
              </p>
              <Button type="button" size="lg" onClick={next} autoFocus data-testid="continue">
                {t("continue")}
              </Button>
            </div>
          ) : (
            <Button type="submit" size="lg" className="w-full" disabled={pending || FIELDS.some((f) => !answers[f].trim())} data-testid="check">
              {t("check")}
            </Button>
          )}
        </div>
      </form>
    </DrillFrame>
  );
}
