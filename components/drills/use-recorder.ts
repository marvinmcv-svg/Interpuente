"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "requesting" | "recording" | "stopped" | "denied" | "unsupported";

const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** Records from the microphone with MediaRecorder. Audio stays in memory until submitted. */
export function useRecorder({ maxSeconds = 180 }: { maxSeconds?: number } = {}) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const resolveStop = useRef<((b: Blob) => void) | null>(null);

  const cleanup = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback((): Promise<Blob | null> => {
    const r = recorder.current;
    if (!r || r.state === "inactive") return Promise.resolve(blob);
    return new Promise((resolve) => {
      resolveStop.current = resolve;
      r.stop();
    });
  }, [blob]);

  const start = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("unsupported");
      return false;
    }
    setState("requesting");
    setBlob(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setState("denied");
      return false;
    }
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream.current, mimeType ? { mimeType } : undefined);
    chunks.current = [];
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = () => {
      const b = new Blob(chunks.current, { type: r.mimeType || mimeType || "audio/webm" });
      cleanup();
      setBlob(b);
      setState("stopped");
      resolveStop.current?.(b);
      resolveStop.current = null;
    };
    recorder.current = r;
    r.start(250);
    setSeconds(0);
    setState("recording");
    const started = Date.now();
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setSeconds(s);
      if (s >= maxSeconds && r.state === "recording") r.stop();
    }, 250);
    return true;
  }, [cleanup, maxSeconds]);

  const reset = useCallback(() => {
    setBlob(null);
    setSeconds(0);
    setState("idle");
  }, []);

  return { state, seconds, blob, start, stop, reset };
}
