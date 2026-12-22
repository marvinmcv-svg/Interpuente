"use client";

import { AlertTriangle, Clock, Loader2, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { finishOralMock } from "@/app/actions/exam";
import { DrillFrame } from "@/components/drills/drill-frame";
import { PlayButton } from "@/components/drills/play-button";
import { RecordPanel } from "@/components/drills/record-panel";
import { SightTimer, sightSeconds } from "@/components/drills/sight-timer";
import { errorKey, submitAttempt } from "@/components/drills/submit";
import { NotePad, type NotePadHandle } from "@/components/notepad/note-pad";
import { Button } from "@/components/ui/button";
import { ORAL_DRILLS } from "@/lib/exam-rules";
import type { PadInput } from "@/lib/notes/pad-schema";

/** One unit as sent to the browser: consecutive lines carry no text (they must be heard). */
export type ClientUnit =
  | { kind: "consecutive"; title: string; setting: string | null; lines: { key: string; speaker: string; language: "en" | "es" }[] }
  | { kind: "sight"; title: string; setting: string | null; key: string; text: string };

type Step = { unit: number; key: string; kind: "consecutive" | "sight"; lastOfUnit: boolean };
type Upload = { key: string; drill: string; audio: Blob; pad: PadInput | null; status: "pending" | "sending" | "done" | "failed"; attemptId?: string; error?: string };

function elapsed(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * The oral mock: every segment plays once, with no pausing and no going back.
 * The learner interprets after each segment; recordings upload and are scored
 * in the background, so no feedback appears until the end. A note pad in exam
 * mode (four blank pages, one pen) sits beside each mini-scenario.
 */
export function OralRunner({ id, units, startedAt }: { id: string; units: ClientUnit[]; startedAt: string }) {
  const t = useTranslations("exam.oralRunner");
  const td = useTranslations("drills");
  const router = useRouter();
  const steps: Step[] = units.flatMap<Step>((u, unit) =>
    u.kind === "consecutive"
      ? u.lines.map((l, i) => ({ unit, key: l.key, kind: "consecutive" as const, lastOfUnit: i === u.lines.length - 1 }))
      : [{ unit, key: u.key, kind: "sight" as const, lastOfUnit: true }],
  );
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [finishing, setFinishing] = useState<"idle" | "grading" | "error">("idle");
  const [now, setNow] = useState(() => Date.now());
  const padRef = useRef<NotePadHandle>(null);
  const unitAudioStart = useRef<number | null>(null);
  const padOpened = useRef(0);
  const sending = useRef(false);

  const step = steps[index];
  const unit = step ? units[step.unit]! : null;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Leaving mid-exam loses the unsent recordings: warn first.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (finishing === "idle") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [finishing]);

  // Background uploads, one at a time, in order.
  useEffect(() => {
    if (sending.current) return;
    const next = uploads.findIndex((u) => u.status === "pending");
    if (next < 0) return;
    sending.current = true;
    const u = uploads[next]!;
    setUploads((all) => all.map((x, i) => (i === next ? { ...x, status: "sending" } : x)));
    submitAttempt({ audio: u.audio, drill: u.drill, item: u.key, mode: "interpret", pad: u.pad }).then(
      (r) => {
        sending.current = false;
        setUploads((all) => all.map((x, i) => (i === next ? { ...x, status: "done", attemptId: r.attemptId } : x)));
      },
      (err) => {
        sending.current = false;
        setUploads((all) => all.map((x, i) => (i === next ? { ...x, status: "failed", error: errorKey(err) } : x)));
      },
    );
  }, [uploads]);

  const done = !step;
  const allSent = uploads.length === steps.length && uploads.every((u) => u.status === "done");
  const failed = uploads.filter((u) => u.status === "failed");

  const grade = useCallback(async () => {
    setFinishing("grading");
    const res = await finishOralMock({ id, attemptIds: uploads.map((u) => u.attemptId!) }).catch(() => ({ ok: false as const, error: "invalid" as const }));
    if (res.ok || res.error === "finished") router.refresh();
    else setFinishing("error");
  }, [id, router, uploads]);

  useEffect(() => {
    if (done && allSent && finishing === "idle") void grade();
  }, [done, allSent, finishing, grade]);

  const clock = useCallback(() => {
    if (!padOpened.current) padOpened.current = performance.now();
    return performance.now() - (unitAudioStart.current ?? padOpened.current);
  }, []);

  const record = async (audio: Blob) => {
    if (!step) return;
    let pad: PadInput | null = null;
    if (step.kind === "consecutive" && step.lastOfUnit) {
      const snap = padRef.current?.snapshot();
      if (snap && snap.strokes.length) pad = { ...snap, drillType: ORAL_DRILLS.consecutive, itemKey: step.key };
    }
    setUploads((all) => [
      ...all,
      { key: step.key, drill: step.kind === "sight" ? ORAL_DRILLS.sight : ORAL_DRILLS.consecutive, audio, pad, status: "pending" },
    ]);
    if (step.lastOfUnit) {
      unitAudioStart.current = null;
      padOpened.current = 0;
    }
    setHeard(false);
    setIndex((i) => i + 1);
  };

  const header = (
    <p className="mt-3 flex items-center justify-center gap-3 text-xs font-black uppercase tracking-wide text-muted-foreground">
      <span>{t("segmentOf", { n: Math.min(index + 1, steps.length), total: steps.length })}</span>
      <span className="inline-flex items-center gap-1 normal-case" role="timer" aria-label={t("elapsed", { time: elapsed(now - new Date(startedAt).getTime()) })}>
        <Clock className="size-3.5" aria-hidden /> {elapsed(now - new Date(startedAt).getTime())}
      </span>
    </p>
  );

  if (done) {
    const sent = uploads.filter((u) => u.status === "done").length;
    return (
      <DrillFrame title={t("title")} progress={1} mic closeHref="/exam">
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-16 text-center" role="status" data-testid="oral-finishing">
          {failed.length > 0 ? (
            <>
              <AlertTriangle className="size-12 text-destructive" aria-hidden />
              <p className="font-bold text-destructive">{td(`errors.${failed[0]!.error as "failed"}`)}</p>
              <Button
                size="lg"
                onClick={() => setUploads((all) => all.map((u) => (u.status === "failed" ? { ...u, status: "pending", error: undefined } : u)))}
              >
                <RotateCcw className="size-4" aria-hidden /> {t("retryUploads", { n: failed.length })}
              </Button>
            </>
          ) : finishing === "error" ? (
            <>
              <p className="font-bold text-destructive">{t("gradeError")}</p>
              <Button size="lg" onClick={() => void grade()}>
                <RotateCcw className="size-4" aria-hidden /> {t("retryGrade")}
              </Button>
            </>
          ) : (
            <>
              <Loader2 className="size-10 animate-spin text-muted-foreground" aria-hidden />
              <p className="text-lg font-black">{allSent ? t("grading") : t("scoring", { done: sent, total: steps.length })}</p>
            </>
          )}
        </div>
      </DrillFrame>
    );
  }

  return (
    <DrillFrame title={t("title")} progress={index / steps.length} mic closeHref="/exam" wide={unit!.kind === "consecutive"}>
      {header}
      <div className={unit!.kind === "consecutive" ? "flex flex-1 flex-col gap-6 py-6 md:grid md:grid-cols-2 md:items-start" : "flex flex-1 flex-col gap-6 py-6"}>
        <div className="flex flex-col items-center gap-5">
          <div className="text-center">
            <p className="text-xs font-black uppercase tracking-wide text-secondary">
              {t(unit!.kind === "consecutive" ? "scenarioLabel" : "sightLabel", { n: step!.unit + 1, total: units.length })}
            </p>
            <h2 className="text-xl font-black">{unit!.title.replace(/^Oral mock · /, "")}</h2>
            {unit!.setting && <p className="text-sm font-semibold text-muted-foreground">{unit!.setting}</p>}
          </div>
          {unit!.kind === "consecutive" ? (
            (() => {
              const line = unit!.lines.find((l) => l.key === step!.key)!;
              return (
                <>
                  <p className="text-center text-lg font-black">
                    {td(line.language === "en" ? "interpretIntoEs" : "interpretIntoEn", { speaker: line.speaker })}
                  </p>
                  <PlayButton
                    key={step!.key}
                    item={step!.key}
                    caption=""
                    lang={line.language}
                    once
                    captionToggle={false}
                    onStart={(at) => {
                      if (unitAudioStart.current === null) unitAudioStart.current = at;
                    }}
                    onEnd={() => setHeard(true)}
                  />
                  {!heard && <p className="text-sm font-semibold text-muted-foreground">{t("listenFirst")}</p>}
                </>
              );
            })()
          ) : (
            <>
              <p className="text-center text-lg font-black">{t("sightInstruction")}</p>
              <SightTimer seconds={sightSeconds(unit!.text)} />
              <article lang="en" className="tile w-full whitespace-pre-line p-5 text-lg font-semibold leading-relaxed" data-testid="source-text">
                {unit!.text}
              </article>
            </>
          )}
        </div>
        {unit!.kind === "consecutive" && (
          <div className="flex flex-col gap-2">
            <NotePad key={step!.unit} ref={padRef} mode="exam" clock={clock} />
          </div>
        )}
        <div className="md:col-span-2">
          <RecordPanel key={step!.key} autoSubmit onSubmit={record} disabled={unit!.kind === "consecutive" && !heard} />
        </div>
      </div>
    </DrillFrame>
  );
}
