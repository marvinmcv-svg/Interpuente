"use client";

import { Download, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Stroke } from "@/db/schema";
import { PAGE_H, PAGE_W, type PageStyle } from "@/lib/notes/pad-schema";
import { exportPdf, renderPage } from "./render";

const fmt = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * Review mode: replays the drill audio and the handwriting together. The
 * scrubber moves both. The page follows whatever was being written at that moment.
 */
export function PadPlayback({
  strokes,
  pageCount,
  pageStyle,
  durationMs,
  audioItem,
  filename,
}: {
  strokes: Stroke[];
  pageCount: number;
  pageStyle: PageStyle;
  durationMs: number;
  /** Practice item whose audio the strokes are synced to (null for free practice). */
  audioItem: string | null;
  filename: string;
}) {
  const t = useTranslations("pad");
  const lastT = Math.max(durationMs, ...strokes.flatMap((s) => [s.points.at(-1)?.t ?? 0, s.erasedAt ?? 0]), 1000);
  const [time, setTime] = useState(lastT);
  const [playing, setPlaying] = useState(false);
  const [page, setPage] = useState(0);
  const [followPage, setFollowPage] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [width, setWidth] = useState(0);
  const timeRef = useRef(time);
  timeRef.current = time;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Which page was being written at time T.
  const pageAt = useCallback(
    (T: number) => {
      let best = 0;
      let bestT = -1;
      for (const s of strokes) {
        const t0 = s.points[0]?.t ?? 0;
        if (t0 <= T && t0 >= bestT) {
          bestT = t0;
          best = s.page;
        }
      }
      return best;
    },
    [strokes],
  );

  const shownPage = followPage ? pageAt(time) : page;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(width * (PAGE_H / PAGE_W) * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderPage(ctx, strokes, shownPage, pageStyle, width / PAGE_W, time);
  }, [width, strokes, shownPage, pageStyle, time]);

  // Playback clock: follows the audio while it plays, then runs on its own.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (nowTs: number) => {
      const audio = audioRef.current;
      let next: number;
      if (audio && !audio.paused && !audio.ended) next = audio.currentTime * 1000;
      else next = timeRef.current + (nowTs - prev);
      prev = nowTs;
      if (next >= lastT) {
        setTime(lastT);
        setPlaying(false);
        return;
      }
      setTime(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, lastT]);

  const seekAudio = (T: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (Number.isFinite(audio.duration) && T / 1000 < audio.duration) {
      audio.currentTime = T / 1000;
      if (playing) void audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (playing) {
      setPlaying(false);
      audio?.pause();
      return;
    }
    const start = time >= lastT ? 0 : time;
    setTime(start);
    setFollowPage(true);
    if (audio) {
      audio.currentTime = start / 1000;
      void audio.play().catch(() => {});
    }
    setPlaying(true);
  };

  return (
    <div className="flex flex-col gap-3" data-testid="pad-playback">
      {audioItem && <audio ref={audioRef} src={`/api/speak?item=${encodeURIComponent(audioItem)}`} preload="auto" />}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={toggle} variant="secondary" size="icon" aria-label={playing ? t("pause") : t("play")} data-testid="playback-toggle">
          {playing ? <Pause className="size-6" aria-hidden /> : <Play className="size-6" aria-hidden />}
        </Button>
        <label className="sr-only" htmlFor="pad-scrubber">
          {t("scrubber")}
        </label>
        <input
          id="pad-scrubber"
          data-testid="pad-scrubber"
          type="range"
          min={0}
          max={Math.round(lastT)}
          step={50}
          value={Math.round(time)}
          onChange={(e) => {
            const T = Number(e.target.value);
            setTime(T);
            setFollowPage(true);
            seekAudio(T);
          }}
          className="h-3 min-w-40 flex-1 accent-[var(--secondary)]"
        />
        <span className="w-24 text-right text-sm font-extrabold tabular-nums">
          {fmt(time)} / {fmt(lastT)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1" role="group" aria-label={t("pages")}>
          {Array.from({ length: pageCount }, (_, p) => (
            <Button
              key={p}
              size="sm"
              variant={shownPage === p ? "secondary" : "outline"}
              onClick={() => {
                setFollowPage(false);
                setPage(p);
              }}
              aria-pressed={shownPage === p}
            >
              {p + 1}
            </Button>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={() => exportPdf(strokes, pageCount, pageStyle, filename)} data-testid="export-pdf">
          <Download className="size-4" aria-hidden /> {t("exportPdf")}
        </Button>
      </div>
      <div ref={wrapRef} className="w-full overflow-hidden rounded-2xl border-2 border-border">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t("playbackLabel", { page: shownPage + 1 })}
          data-testid="playback-canvas"
          className="block"
          style={{ width: width || "100%", height: width ? width * (PAGE_H / PAGE_W) : undefined }}
        />
      </div>
    </div>
  );
}
