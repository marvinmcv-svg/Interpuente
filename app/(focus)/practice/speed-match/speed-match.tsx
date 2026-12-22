"use client";

import { Dumbbell, PartyPopper, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { finishSpeedMatch } from "@/app/actions/drills";
import { DrillFrame } from "@/components/drills/drill-frame";
import { EmptyState } from "@/components/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Pair = { id: string; english: string; spanish: string };
const ROUND = 5;

function shuffle<T>(a: T[]): T[] {
  return [...a].sort(() => Math.random() - 0.5);
}

/** Timed matching of English and Spanish terms, five pairs per round. */
export function SpeedMatch({ pairs, seconds }: { pairs: Pair[]; seconds: number }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  const rounds = useMemo(() => {
    const out: Pair[][] = [];
    for (let i = 0; i < pairs.length; i += ROUND) out.push(pairs.slice(i, i + ROUND));
    return out;
  }, [pairs]);
  const [started, setStarted] = useState(false);
  const [round, setRound] = useState(0);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [remaining, setRemaining] = useState(seconds);
  const [result, setResult] = useState<{ score: number; xp: number } | null>(null);
  const [finished, setFinished] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const startedAt = useRef(0);

  const current = rounds[round] ?? [];
  const [leftOrder, setLeftOrder] = useState<Pair[]>([]);
  const [rightOrder, setRightOrder] = useState<Pair[]>([]);
  useEffect(() => {
    setLeftOrder(shuffle(current));
    setRightOrder(shuffle(current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, rounds]);

  const finish = async (matchedCount: number, mistakeCount: number) => {
    if (finished) return;
    setFinished(true);
    const unmatched = pairs.length - matchedCount;
    setSaveFailed(false);
    const res = await finishSpeedMatch({
      pairs: Math.max(1, matchedCount),
      mistakes: mistakeCount + unmatched,
      seconds: (performance.now() - startedAt.current) / 1000,
    }).catch(() => ({ ok: false as const }));
    if (res.ok) setResult({ score: res.score, xp: res.xp });
    else setSaveFailed(true);
  };

  // Countdown.
  useEffect(() => {
    if (!started || finished) return;
    if (remaining <= 0) {
      void finish(matched.size, mistakes);
      return;
    }
    const id = setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => clearTimeout(id);
  });

  // Checks a pair as soon as one tile on each side is selected.
  const select = (side: "en" | "es", id: string) => {
    if (wrong.length || finished) return;
    const l = side === "en" ? id : left;
    const r = side === "es" ? id : right;
    if (!l || !r) {
      if (side === "en") setLeft(id);
      else setRight(id);
      return;
    }
    if (l === r) {
      const next = new Set(matched).add(l);
      setMatched(next);
      setLeft(null);
      setRight(null);
      if (current.every((p) => next.has(p.id))) {
        if (round + 1 < rounds.length) setTimeout(() => setRound((x) => x + 1), 300);
        else void finish(next.size, mistakes);
      }
      return;
    }
    setMistakes((m) => m + 1);
    setLeft(l);
    setRight(r);
    setWrong([l, r]);
    setTimeout(() => {
      setWrong([]);
      setLeft(null);
      setRight(null);
    }, 450);
  };

  if (pairs.length < 2) {
    return (
      <DrillFrame title={tn("speed-match")} mic={false}>
        <EmptyState icon={Dumbbell} title={t("noContent")} body={t("noContentBody")} className="my-10" />
      </DrillFrame>
    );
  }

  if (!started) {
    return (
      <DrillFrame title={tn("speed-match")} mic={false}>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
          <Timer className="size-20 text-xp-text" aria-hidden />
          <h1 className="text-3xl font-black">{tn("speed-match")}</h1>
          <p className="max-w-md font-semibold text-muted-foreground">{t("speedMatch.intro", { pairs: pairs.length, seconds })}</p>
          <Button
            size="lg"
            className="w-full max-w-sm"
            data-testid="start-game"
            onClick={() => {
              startedAt.current = performance.now();
              setStarted(true);
            }}
          >
            {t("start")}
          </Button>
        </div>
      </DrillFrame>
    );
  }

  if (finished) {
    return (
      <DrillFrame title={tn("speed-match")} progress={1} mic={false}>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="drill-complete">
          <PartyPopper className="size-20 text-xp" aria-hidden />
          <h2 className="text-3xl font-black text-primary">{remaining <= 0 ? t("speedMatch.timeUp") : t("doneTitle")}</h2>
          <p className="text-lg font-bold">{t("speedMatch.summary", { matched: matched.size, total: pairs.length, mistakes })}</p>
          {saveFailed && (
            <p role="alert" className="font-bold text-destructive">
              {t("errors.notSaved")}
            </p>
          )}
          {result && (
            <>
              <p className="font-bold" data-testid="game-score">
                {t("result.score")}: {result.score}/100
              </p>
              <p className="inline-flex items-center gap-1 rounded-2xl bg-xp px-3 py-1.5 font-black text-[#4b3800]">
                <Sparkles className="size-4" aria-hidden /> {t("result.xp", { xp: result.xp })}
              </p>
            </>
          )}
          <div className="flex w-full max-w-sm flex-col gap-3">
            <Link href="/practice/speed-match" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              {t("playAgain")}
            </Link>
            <Link href="/practice" className={buttonVariants({ size: "lg" })}>
              {t("continue")}
            </Link>
          </div>
        </div>
      </DrillFrame>
    );
  }

  const tile = (side: "en" | "es", p: Pair) => {
    const done = matched.has(p.id);
    const selected = side === "en" ? left === p.id : right === p.id;
    const isWrong = selected && wrong.length > 0;
    return (
      <button
        key={`${side}-${p.id}`}
        type="button"
        lang={side}
        disabled={done}
        data-side={side}
        data-pair={p.id}
        aria-pressed={selected}
        onClick={() => select(side, p.id)}
        className={cn(
          "press min-h-16 rounded-2xl border-2 px-3 py-3 text-center font-bold outline-none [--press-shadow:var(--border)] focus-visible:ring-4 focus-visible:ring-ring/40",
          done
            ? "border-transparent bg-muted text-muted-foreground/40 shadow-none!"
            : selected
              ? "border-secondary bg-secondary-soft [--press-shadow:var(--secondary)]"
              : "border-border bg-card hover:bg-muted",
          isWrong && "animate-pulse border-destructive bg-destructive-soft [--press-shadow:var(--destructive)]",
        )}
      >
        {side === "en" ? p.english : p.spanish}
      </button>
    );
  };

  return (
    <DrillFrame title={tn("speed-match")} progress={matched.size / pairs.length} mic={false}>
      <div className="flex items-center justify-between py-4">
        <h1 className="text-xl font-black">{t("speedMatch.prompt")}</h1>
        <span
          className={cn("inline-flex items-center gap-1 rounded-xl px-3 py-1 font-black tabular-nums", remaining <= 10 ? "bg-destructive-soft text-destructive" : "bg-muted")}
          role="timer"
          aria-label={t("speedMatch.remaining", { seconds: remaining })}
        >
          <Timer className="size-5" aria-hidden /> {remaining}s
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 pb-8" data-testid="speed-board">
        <div className="flex flex-col gap-3">{leftOrder.map((p) => tile("en", p))}</div>
        <div className="flex flex-col gap-3">{rightOrder.map((p) => tile("es", p))}</div>
      </div>
      <p className="sr-only" aria-live="polite">
        {t("speedMatch.summary", { matched: matched.size, total: pairs.length, mistakes })}
      </p>
    </DrillFrame>
  );
}
