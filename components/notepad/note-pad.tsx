"use client";

import {
  BoxSelect,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FilePlus2,
  Highlighter,
  PenLine,
  Redo2,
  Undo2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createSymbol } from "@/app/actions/notes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Stroke, StrokePoint } from "@/db/schema";
import { EXAM_PAGES, PAGE_H, PAGE_STYLES, PAGE_W, type PadInput, type PageStyle } from "@/lib/notes/pad-schema";
import { cn } from "@/lib/utils";
import { BASE_WIDTH, drawStroke, hitStroke, renderPage } from "./render";

export type Tool = "pen" | "highlighter" | "eraser" | "select";
type Action = { type: "add"; stroke: Stroke } | { type: "erase"; ids: string[] };
type Rect = { x0: number; y0: number; x1: number; y1: number };

export type NotePadHandle = {
  /** Snapshot ready for savePad / submitAttempt. */
  snapshot: () => Omit<PadInput, "drillType" | "itemKey">;
  strokes: () => Stroke[];
  pageCount: () => number;
  pageStyle: () => PageStyle;
};

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Handwriting pad (Pointer Events): stylus, finger and mouse, with pressure
 * where the device reports it. While a pen is in use, touch input is ignored
 * (palm rejection). Every point carries a timestamp from `clock`, relative to
 * the drill audio, for synced playback later.
 *
 * Exam mode: exactly four blank pages, one pen, no undo, no symbol tools.
 */
export function NotePad({
  mode = "practice",
  clock,
  initialStyle = "blank",
  className,
  ref,
  onDirty,
  initialTool = "pen",
}: {
  mode?: "practice" | "exam";
  /** Milliseconds on the drill clock. Defaults to time since the pad opened. */
  clock?: () => number;
  initialStyle?: PageStyle;
  className?: string;
  ref?: Ref<NotePadHandle>;
  onDirty?: () => void;
  initialTool?: Tool;
}) {
  const t = useTranslations("pad");
  const exam = mode === "exam";
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [pageCount, setPageCount] = useState(exam ? EXAM_PAGES : 1);
  const [page, setPage] = useState(0);
  const [tool, setTool] = useState<Tool>(exam ? "pen" : initialTool);
  const [style, setStyle] = useState<PageStyle>(exam ? "blank" : initialStyle);
  const [undo, setUndo] = useState<Action[]>([]);
  const [redo, setRedo] = useState<Action[]>([]);
  const [selection, setSelection] = useState<Rect | null>(null);
  const [symbolMeaning, setSymbolMeaning] = useState("");
  const [symbolStatus, setSymbolStatus] = useState<"idle" | "saving" | "saved" | "error" | "empty">("idle");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const startedAt = useRef<number>(0);
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  const drawing = useRef<{ pointerId: number; stroke?: Stroke; erased?: string[]; rect?: Rect } | null>(null);
  const penUntil = useRef(0);
  const penDown = useRef(false);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  const now = useCallback(() => Math.max(0, Math.round(clock ? clock() : performance.now() - startedAt.current)), [clock]);

  useImperativeHandle(
    ref,
    () => ({
      snapshot: () => ({
        mode,
        pageStyle: style,
        pageCount,
        strokes: strokesRef.current,
        durationMs: Math.max(now(), ...strokesRef.current.flatMap((s) => s.points.map((p) => p.t))),
      }),
      strokes: () => strokesRef.current,
      pageCount: () => pageCount,
      pageStyle: () => style,
    }),
    [mode, style, pageCount, now],
  );

  // Track the container width so the page fills it.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = width / PAGE_W;

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width) return;
    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderPage(ctx, strokesRef.current, page, style, scale);
    const sel = drawing.current?.rect ?? selection;
    if (sel) {
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = "#1899d6";
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.min(sel.x0, sel.x1) * scale,
        Math.min(sel.y0, sel.y1) * scale,
        Math.abs(sel.x1 - sel.x0) * scale,
        Math.abs(sel.y1 - sel.y0) * scale,
      );
      ctx.setLineDash([]);
    }
  }, [page, style, scale, width, selection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(width * (PAGE_H / PAGE_W) * dpr);
    redraw();
  }, [width, redraw]);

  useEffect(redraw, [strokes, redraw]);

  const toPage = (e: { clientX: number; clientY: number }) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: round((e.clientX - r.left) / scale), y: round((e.clientY - r.top) / scale) };
  };

  const point = (e: PointerEvent | React.PointerEvent): StrokePoint => {
    const { x, y } = toPage(e);
    const p = e.pointerType === "pen" ? Math.max(0.05, Math.round(e.pressure * 100) / 100) : 0.5;
    return { x, y, p, t: now() };
  };

  const rejectTouch = (e: React.PointerEvent) => e.pointerType === "touch" && (penDown.current || performance.now() < penUntil.current);

  const commit = (action: Action) => {
    setUndo((u) => [...u, action]);
    setRedo([]);
    onDirty?.();
  };

  const eraseAt = (e: React.PointerEvent | PointerEvent) => {
    const { x, y } = toPage(e);
    const t0 = now();
    const hits = strokesRef.current.filter((s) => s.page === page && s.erasedAt === undefined && hitStroke(s, x, y, 10));
    if (!hits.length) return;
    const ids = new Set(hits.map((h) => h.id));
    drawing.current?.erased?.push(...ids);
    setStrokes((all) => all.map((s) => (ids.has(s.id) ? { ...s, erasedAt: t0 } : s)));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "pen") penDown.current = true;
    if (rejectTouch(e) || drawing.current) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "select") {
      const { x, y } = toPage(e);
      setSelection(null);
      setSymbolStatus("idle");
      drawing.current = { pointerId: e.pointerId, rect: { x0: x, y0: y, x1: x, y1: y } };
      return;
    }
    if (tool === "eraser") {
      drawing.current = { pointerId: e.pointerId, erased: [] };
      eraseAt(e);
      return;
    }
    const stroke: Stroke = { id: newId(), tool, page, width: BASE_WIDTH[tool], points: [point(e)] };
    drawing.current = { pointerId: e.pointerId, stroke };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drawing.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (d.rect) {
      const { x, y } = toPage(e);
      d.rect = { ...d.rect, x1: x, y1: y };
      redraw();
      return;
    }
    if (d.erased) {
      eraseAt(e);
      return;
    }
    if (!d.stroke) return;
    const events = typeof e.nativeEvent.getCoalescedEvents === "function" ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent];
    const ctx = canvasRef.current!.getContext("2d")!;
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = point(ev);
      const last = d.stroke.points[d.stroke.points.length - 1]!;
      if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 0.8) continue;
      d.stroke.points.push(p);
      // Draw just the new segment.
      drawStroke(ctx, { ...d.stroke, points: [last, p] }, scale);
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "pen") {
      penDown.current = false;
      penUntil.current = performance.now() + 600;
    }
    const d = drawing.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drawing.current = null;
    if (d.rect) {
      const r = d.rect;
      if (Math.abs(r.x1 - r.x0) > 10 && Math.abs(r.y1 - r.y0) > 10) setSelection(r);
      redraw();
      return;
    }
    if (d.erased) {
      if (d.erased.length) commit({ type: "erase", ids: [...new Set(d.erased)] });
      return;
    }
    if (d.stroke) {
      const s = d.stroke;
      setStrokes((all) => [...all, s]);
      commit({ type: "add", stroke: s });
    }
  };

  const doUndo = () => {
    const a = undo[undo.length - 1];
    if (!a || exam) return;
    setUndo((u) => u.slice(0, -1));
    setRedo((r) => [...r, a]);
    if (a.type === "add") setStrokes((all) => all.filter((s) => s.id !== a.stroke.id));
    else setStrokes((all) => all.map((s) => (a.ids.includes(s.id) ? { ...s, erasedAt: undefined } : s)));
  };

  const doRedo = () => {
    const a = redo[redo.length - 1];
    if (!a || exam) return;
    setRedo((r) => r.slice(0, -1));
    setUndo((u) => [...u, a]);
    if (a.type === "add") setStrokes((all) => [...all, a.stroke]);
    else {
      const t0 = now();
      setStrokes((all) => all.map((s) => (a.ids.includes(s.id) ? { ...s, erasedAt: t0 } : s)));
    }
  };

  // Keyboard: Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.
  useEffect(() => {
    if (exam) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea")) return;
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const saveSymbol = async () => {
    if (!selection || !symbolMeaning.trim()) return;
    const x0 = Math.min(selection.x0, selection.x1);
    const y0 = Math.min(selection.y0, selection.y1);
    const w = Math.abs(selection.x1 - selection.x0);
    const h = Math.abs(selection.y1 - selection.y0);
    const inside = strokes.filter(
      (s) =>
        s.page === page &&
        s.erasedAt === undefined &&
        s.tool !== "eraser" &&
        s.points.some((p) => p.x >= x0 && p.x <= x0 + w && p.y >= y0 && p.y <= y0 + h),
    );
    if (!inside.length) {
      setSymbolStatus("empty");
      return;
    }
    // Fit the selection into a 1000-unit square, centred.
    const k = 900 / Math.max(w, h);
    const ox = (1000 - w * k) / 2;
    const oy = (1000 - h * k) / 2;
    const normalized: Stroke[] = inside.map((s) => ({
      id: s.id,
      tool: s.tool,
      page: 0,
      width: Math.min(80, (s.width ?? BASE_WIDTH[s.tool]) * k),
      points: s.points.map((p) => ({ x: round((p.x - x0) * k + ox), y: round((p.y - y0) * k + oy), p: p.p, t: 0 })),
    }));
    setSymbolStatus("saving");
    const res = await createSymbol({ meaning: symbolMeaning.trim(), strokes: normalized }).catch(() => ({ ok: false as const }));
    setSymbolStatus(res.ok ? "saved" : "error");
    if (res.ok) {
      setSelection(null);
      setSymbolMeaning("");
    }
  };

  const tools: { id: Tool; icon: typeof PenLine; label: string }[] = exam
    ? [{ id: "pen", icon: PenLine, label: t("pen") }]
    : [
        { id: "pen", icon: PenLine, label: t("pen") },
        { id: "highlighter", icon: Highlighter, label: t("highlighter") },
        { id: "eraser", icon: Eraser, label: t("eraser") },
        { id: "select", icon: BoxSelect, label: t("select") },
      ];

  return (
    <div className={cn("flex flex-col gap-3", className)} data-testid="note-pad" data-mode={mode}>
      <div role="toolbar" aria-label={t("toolbar")} className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-2xl border-2 border-border p-1">
          {tools.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTool(id);
                if (id !== "select") setSelection(null);
              }}
              aria-pressed={tool === id}
              aria-label={label}
              title={label}
              className={cn(
                "flex size-10 items-center justify-center rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                tool === id ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-5" aria-hidden />
            </button>
          ))}
        </div>
        {!exam && (
          <>
            <Button variant="outline" size="icon-sm" onClick={doUndo} disabled={!undo.length} aria-label={t("undo")} title={t("undo")}>
              <Undo2 className="size-5" aria-hidden />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={doRedo} disabled={!redo.length} aria-label={t("redo")} title={t("redo")}>
              <Redo2 className="size-5" aria-hidden />
            </Button>
            <label className="sr-only" htmlFor="pad-style">
              {t("pageStyle")}
            </label>
            <select
              id="pad-style"
              value={style}
              onChange={(e) => setStyle(e.target.value as PageStyle)}
              className="h-10 rounded-xl border-2 border-border bg-card px-2 text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
            >
              {PAGE_STYLES.map((s) => (
                <option key={s} value={s}>
                  {t(`styles.${s}`)}
                </option>
              ))}
            </select>
          </>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} aria-label={t("prevPage")}>
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
          <span className="min-w-16 text-center text-sm font-extrabold" aria-live="polite" data-testid="pad-page">
            {t("pageOf", { page: page + 1, total: pageCount })}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={page >= pageCount - 1}
            aria-label={t("nextPage")}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
          {!exam && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setPageCount((n) => Math.min(50, n + 1));
                setPage(pageCount);
              }}
              aria-label={t("addPage")}
              title={t("addPage")}
            >
              <FilePlus2 className="size-5" aria-hidden />
            </Button>
          )}
        </div>
      </div>

      <div ref={wrapRef} className="w-full overflow-hidden rounded-2xl border-2 border-border shadow-[0_2px_0_0_var(--border)]">
        <canvas
          ref={canvasRef}
          data-testid="pad-canvas"
          aria-label={t("canvasLabel", { page: page + 1 })}
          role="img"
          className="block touch-none select-none"
          style={{ width: width || "100%", height: width ? width * (PAGE_H / PAGE_W) : undefined, cursor: tool === "select" ? "crosshair" : "default" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>

      {!exam && tool === "select" && (
        <div className="tile flex flex-col gap-2 p-3" aria-live="polite">
          {selection ? (
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                void saveSymbol();
              }}
            >
              <label className="sr-only" htmlFor="symbol-meaning">
                {t("symbolMeaning")}
              </label>
              <Input
                id="symbol-meaning"
                value={symbolMeaning}
                onChange={(e) => setSymbolMeaning(e.target.value)}
                placeholder={t("symbolMeaning")}
                maxLength={80}
                required
              />
              <Button type="submit" variant="secondary" disabled={symbolStatus === "saving" || !symbolMeaning.trim()}>
                {t("saveSymbol")}
              </Button>
            </form>
          ) : (
            <p className="text-sm font-semibold text-muted-foreground">{t("selectHint")}</p>
          )}
          {symbolStatus === "saved" && (
            <p role="status" className="text-sm font-bold text-primary">
              {t("symbolSaved")}
            </p>
          )}
          {symbolStatus === "empty" && <p className="text-sm font-bold text-destructive">{t("symbolEmpty")}</p>}
          {symbolStatus === "error" && <p className="text-sm font-bold text-destructive">{t("symbolError")}</p>}
        </div>
      )}
    </div>
  );
}
