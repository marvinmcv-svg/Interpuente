"use client";

import { Eraser, PartyPopper } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { reviewSymbol } from "@/app/actions/notes";
import { DrillFrame } from "@/components/drills/drill-frame";
import { SymbolGlyph } from "@/components/notepad/symbol-glyph";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Stroke } from "@/db/schema";
import { cn } from "@/lib/utils";

type Sym = { id: string; meaning: string; strokes: Stroke[] };

/** Small square to sketch a symbol from memory (not saved). */
function SketchBox() {
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const t = useTranslations("symbols");
  const clear = () => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(0, 0, c.width, c.height);
  };
  useEffect(clear, []);
  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 600, y: ((e.clientY - r.top) / r.height) * 600 };
  };
  return (
    <div className="flex flex-col items-center gap-2">
      <canvas
        ref={ref}
        width={600}
        height={600}
        role="img"
        aria-label={t("sketchArea")}
        className="aspect-square w-full max-w-72 touch-none rounded-2xl border-2 border-border"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = pos(e);
        }}
        onPointerMove={(e) => {
          if (!last.current) return;
          const p = pos(e);
          const ctx = ref.current!.getContext("2d")!;
          ctx.strokeStyle = "#1f2a30";
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(last.current.x, last.current.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last.current = p;
        }}
        onPointerUp={() => (last.current = null)}
      />
      <Button variant="ghost" size="sm" onClick={clear}>
        <Eraser className="size-4" aria-hidden /> {t("clear")}
      </Button>
    </div>
  );
}

/** Spaced repetition over the learner's own symbols: draw it (or pick it), reveal, rate. */
export function SymbolDrill({ cards, bank, total }: { cards: Sym[]; bank: Sym[]; total: number }) {
  const t = useTranslations("symbols");
  const td = useTranslations("drills");
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"draw" | "pick">(bank.length >= 4 ? "pick" : "draw");
  const [revealed, setRevealed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const card = cards[index];

  const options = useMemo(() => {
    if (!card) return [];
    const others = bank.filter((b) => b.id !== card.id).sort(() => Math.random() - 0.5).slice(0, 3);
    return [card, ...others].sort(() => Math.random() - 0.5);
  }, [card, bank]);

  if (total === 0 || !card) {
    return (
      <DrillFrame title={t("drillTitle")} mic={false} closeHref="/notes/symbols" progress={cards.length ? 1 : undefined}>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 text-center" data-testid="drill-complete">
          <PartyPopper className="size-16 text-xp" aria-hidden />
          <p className="max-w-sm text-lg font-bold">{total === 0 ? t("empty") : cards.length ? td("doneTitle") : t("nothingDue")}</p>
          <Link href="/notes/symbols" className={cn(buttonVariants({ size: "lg" }), "w-full max-w-sm")}>
            {td("continue")}
          </Link>
        </div>
      </DrillFrame>
    );
  }

  const rate = async (rating: number) => {
    if (saving) return;
    setSaving(true);
    setError(false);
    const res = await reviewSymbol({ id: card.id, rating }).catch(() => ({ ok: false as const }));
    setSaving(false);
    if (!res.ok) {
      setError(true);
      return;
    }
    setRevealed(false);
    setPicked(null);
    setIndex((i) => i + 1);
  };

  return (
    <DrillFrame title={t("drillTitle")} mic={false} closeHref="/notes/symbols" progress={index / cards.length}>
      <div className="flex flex-1 flex-col items-center gap-5 py-6">
        {bank.length >= 4 && (
          <div className="flex rounded-2xl border-2 border-border p-1" role="group" aria-label={t("modeLabel")}>
            {(["pick", "draw"] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className={cn("rounded-xl px-3 py-1.5 text-sm font-black", mode === m ? "bg-secondary text-secondary-foreground" : "text-muted-foreground")}
              >
                {t(`modes.${m}`)}
              </button>
            ))}
          </div>
        )}
        <p className="text-sm font-black uppercase tracking-wide text-muted-foreground">{t("prompt")}</p>
        <h1 className="text-3xl font-black">{card.meaning}</h1>
        {mode === "draw" ? (
          <SketchBox key={card.id} />
        ) : (
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t("pickLabel")}>
            {options.map((o, i) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={picked === o.id}
                aria-label={t("optionN", { n: i + 1 })}
                disabled={revealed}
                onClick={() => {
                  setPicked(o.id);
                  setRevealed(true);
                }}
                className={cn(
                  "rounded-2xl border-2 p-2 outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                  revealed && o.id === card.id ? "border-primary bg-primary-soft" : revealed && picked === o.id ? "border-destructive bg-destructive-soft" : "border-border",
                )}
              >
                <SymbolGlyph strokes={o.strokes} label={t("optionN", { n: i + 1 })} className="size-28" />
              </button>
            ))}
          </div>
        )}
        {revealed ? (
          <div className="flex w-full flex-col items-center gap-3" role="status">
            {mode === "draw" && <SymbolGlyph strokes={card.strokes} label={card.meaning} className="size-32" />}
            {mode === "pick" && <p className={cn("font-black", picked === card.id ? "text-primary" : "text-destructive")}>{picked === card.id ? td("correct") : td("incorrect")}</p>}
            <p className="font-bold">{t("howWell")}</p>
            {error && (
              <p role="alert" className="font-bold text-destructive">
                {td("errors.failed")}
              </p>
            )}
            <div className="grid w-full grid-cols-4 gap-2">
              {([1, 2, 3, 4] as const).map((r) => (
                <Button key={r} variant={r === 1 ? "destructive" : r === 3 ? "default" : "outline"} disabled={saving} onClick={() => rate(r)}>
                  {t(`ratings.${r}`)}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          mode === "draw" && (
            <Button size="lg" className="w-full max-w-sm" onClick={() => setRevealed(true)}>
              {t("reveal")}
            </Button>
          )
        )}
      </div>
    </DrillFrame>
  );
}
