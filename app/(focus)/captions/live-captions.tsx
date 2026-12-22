"use client";

import { ArrowDown, History, Loader2, Mic, Pause, Play, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { noteSavedTerm, startLiveSession } from "@/app/actions/captions";
import type { DeckOption } from "@/components/add-to-deck";
import { CaptionLine } from "@/components/captions/caption-line";
import { useChunkRecorder } from "@/components/captions/use-chunk-recorder";
import { lookupTerm, TermSheet, type SheetTerm } from "@/components/captions/term-sheet";
import { DrillFrame } from "@/components/drills/drill-frame";
import { Button, buttonVariants } from "@/components/ui/button";
import type { LiveLine } from "@/db/schema";
import { glossaryMatchers } from "@/lib/captions/highlight";
import type { GlossaryTerm } from "@/lib/glossary";
import { cn } from "@/lib/utils";

/** Length of each audio chunk sent for transcription. */
const CHUNK_MS = 3000;

type Status = "idle" | "starting" | "listening" | "paused" | "ended";

/**
 * Live captions (practice only): microphone → short audio chunks → server
 * transcribes, detects English/Spanish and translates → lines appear at the bottom.
 */
export function LiveCaptions({ decks }: { decks: DeckOption[] }) {
  const t = useTranslations("captions");
  const td = useTranslations("drills");
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lines, setLines] = useState<LiveLine[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [sheet, setSheet] = useState<{ word: string; term: SheetTerm | null } | null>(null);
  const [stick, setStick] = useState(true);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const bottom = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<string | null>(null);

  // Glossary for highlighting and word lookup (cached offline by the service worker).
  useEffect(() => {
    fetch("/api/glossary")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items: GlossaryTerm[] }) => setTerms(d.items))
      .catch(() => {});
  }, []);
  const matchers = useMemo(() => glossaryMatchers(terms), [terms]);

  const send = useCallback(
    (blob: Blob, seq: number) => {
      const id = sessionRef.current;
      if (!id) return;
      setPending((n) => n + 1);
      // One request at a time keeps the lines in order.
      queue.current = queue.current.then(async () => {
        try {
          const form = new FormData();
          form.set("session", id);
          form.set("seq", String(seq));
          form.set("audio", blob, `chunk-${seq}.webm`);
          const res = await fetch("/api/captions/chunk", { method: "POST", body: form });
          const body = (await res.json().catch(() => ({}))) as { lines?: LiveLine[]; error?: string };
          if (!res.ok) {
            const key = body.error === "ai_cap_reached" ? "capReached" : body.error === "ai_not_configured" ? "notConfigured" : "failed";
            setError(td(`errors.${key}`));
            if (key !== "failed") {
              void recorder.pause();
              setStatus("paused");
            }
            return;
          }
          if (body.lines?.length) setLines((ls) => [...ls, ...body.lines!]);
        } catch {
          setError(td("errors.failed"));
        } finally {
          setPending((n) => n - 1);
        }
      });
    },
    // recorder is stable enough for pause; avoid a dependency loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [td],
  );

  const recorder = useChunkRecorder({ chunkMs: CHUNK_MS, onChunk: send });

  // Follow the newest line unless the learner scrolled up to re-read.
  useEffect(() => {
    const onScroll = () => setStick(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!stick) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottom.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" });
  }, [lines, stick]);

  const start = async () => {
    setError(null);
    setStatus("starting");
    let id = sessionRef.current;
    if (!id) {
      id = (await startLiveSession().catch(() => null))?.id ?? null;
      if (!id) {
        setError(td("errors.failed"));
        setStatus("idle");
        return;
      }
      sessionRef.current = id;
      setSessionId(id);
    }
    const ok = await recorder.start();
    setStatus(ok ? "listening" : "idle");
  };

  const pause = () => {
    void recorder.pause();
    setStatus("paused");
  };

  const end = async () => {
    setStatus("ended");
    await recorder.stop();
    await queue.current;
    if (sessionRef.current) router.push(`/captions/sessions/${sessionRef.current}`);
  };

  const micError =
    recorder.state === "denied" ? td("errors.micDenied") : recorder.state === "unsupported" ? td("errors.unsupported") : null;

  return (
    <DrillFrame title={t("title")} mic closeHref="/practice" wide>
      <div className="flex items-center justify-between gap-2 pt-4">
        <h1 className="text-2xl font-black">{t("title")}</h1>
        <Link href="/captions/sessions" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <History className="size-4" aria-hidden /> {t("pastSessions")}
        </Link>
      </div>

      {lines.length === 0 && (
        <div className="flex flex-col gap-3 py-8 text-center">
          <p className="text-lg font-bold">{t("intro")}</p>
          <p className="text-sm font-semibold text-muted-foreground">{t("privacy")}</p>
          <ul className="mx-auto flex flex-wrap justify-center gap-2 text-xs font-black" aria-label={t("legend")}>
            {(["number", "dose", "date", "drug", "body", "term"] as const).map((k) => (
              <li key={k} className={cn("rounded-lg px-2 py-1", k === "term" ? "border-2 border-border" : CAPTION_LEGEND[k])}>
                {t(`kinds.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <section role="log" aria-live="polite" aria-label={t("transcript")} className="flex flex-col gap-3 py-4" data-testid="caption-log">
        {lines.map((line, i) => (
          <CaptionLine
            key={i}
            line={line}
            matchers={matchers}
            onWord={(word, termId) => setSheet({ word, term: lookupTerm(terms, word, termId) })}
          />
        ))}
        <div ref={bottom} className="scroll-mb-44" />
      </section>

      {!stick && lines.length > 0 && (
        <Button
          variant="secondary"
          size="sm"
          className="fixed bottom-28 left-1/2 z-20 -translate-x-1/2"
          onClick={() => {
            setStick(true);
            bottom.current?.scrollIntoView({ block: "end" });
          }}
        >
          <ArrowDown className="size-4" aria-hidden /> {t("latest")}
        </Button>
      )}

      <div className="sticky bottom-0 -mx-4 mt-auto border-t-2 border-border bg-background px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        {(error || micError) && (
          <p role="alert" className="mb-3 text-center font-bold text-destructive">
            {error ?? micError}
          </p>
        )}
        <p className="mb-3 flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground" aria-live="polite" data-testid="caption-status" data-pending={pending}>
          {status === "listening" && <span className="size-2.5 animate-pulse rounded-full bg-destructive motion-reduce:animate-none" aria-hidden />}
          {pending > 0 && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t(`status.${status === "starting" ? "idle" : status}`)}
        </p>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          {status === "listening" ? (
            <Button size="lg" variant="secondary" onClick={pause} data-testid="pause-captions">
              <Pause className="size-5" aria-hidden /> {t("pause")}
            </Button>
          ) : (
            <Button size="lg" onClick={start} disabled={status === "starting" || status === "ended"} data-testid="start-captions">
              {sessionId ? <Play className="size-5" aria-hidden /> : <Mic className="size-5" aria-hidden />}
              {sessionId ? t("resume") : t("start")}
            </Button>
          )}
          <Button size="lg" variant="outline" onClick={end} disabled={!sessionId || status === "ended"} data-testid="end-captions" aria-label={t("end")}>
            <Square className="size-5" aria-hidden />
            <span className="hidden sm:inline">{t("end")}</span>
          </Button>
        </div>
      </div>

      {sheet && (
        <TermSheet
          word={sheet.word}
          term={sheet.term}
          decks={decks}
          onClose={() => setSheet(null)}
          onAdded={(termId) => sessionId && void noteSavedTerm({ sessionId, termId })}
        />
      )}
    </DrillFrame>
  );
}

const CAPTION_LEGEND = {
  number: "bg-xp/30",
  dose: "bg-destructive-soft text-destructive",
  date: "bg-secondary-soft text-secondary-shadow dark:text-secondary",
  drug: "bg-[#f3e8ff] text-[#7c3aed] dark:bg-[#2e1f45] dark:text-[#c4a5ff]",
  body: "bg-primary-soft text-primary-shadow dark:text-primary",
} as const;
