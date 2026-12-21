"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ChunkRecorderState = "idle" | "requesting" | "listening" | "paused" | "denied" | "unsupported";

const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/**
 * Records the microphone in short, self-contained chunks: the recorder is
 * restarted every `chunkMs`, so each blob is a complete file a speech-to-text
 * provider can decode on its own. Chunks are numbered in order (seq).
 */
export function useChunkRecorder({ chunkMs, onChunk }: { chunkMs: number; onChunk: (blob: Blob, seq: number) => void }) {
  const [state, setState] = useState<ChunkRecorderState>("idle");
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const running = useRef(false);
  const onChunkRef = useRef(onChunk);
  useEffect(() => {
    onChunkRef.current = onChunk;
  }, [onChunk]);

  const mimeType = () => TYPES.find((t) => MediaRecorder.isTypeSupported(t));

  const startSegment = useCallback(() => {
    if (!stream.current || !running.current) return;
    const type = mimeType();
    const r = new MediaRecorder(stream.current, type ? { mimeType: type } : undefined);
    const parts: Blob[] = [];
    r.ondataavailable = (e) => {
      if (e.data.size) parts.push(e.data);
    };
    r.onstop = () => {
      const blob = new Blob(parts, { type: r.mimeType || type || "audio/webm" });
      if (blob.size) onChunkRef.current(blob, seq.current++);
      if (running.current) startSegment();
    };
    recorder.current = r;
    r.start();
    timer.current = setTimeout(() => r.state !== "inactive" && r.stop(), chunkMs);
  }, [chunkMs]);

  /** Stops recording; resolves once the last chunk has been handed to onChunk. */
  const release = useCallback((): Promise<void> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    running.current = false;
    const r = recorder.current;
    const done =
      r && r.state !== "inactive"
        ? new Promise<void>((resolve) => r.addEventListener("stop", () => setTimeout(resolve, 0), { once: true }))
        : Promise.resolve();
    if (r && r.state !== "inactive") r.stop();
    return done.then(() => {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    });
  }, []);

  useEffect(
    () => () => {
      void release();
    },
    [release],
  );

  const start = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("unsupported");
      return false;
    }
    setState("requesting");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setState("denied");
      return false;
    }
    running.current = true;
    setState("listening");
    startSegment();
    return true;
  }, [startSegment]);

  /** Pause: the current chunk is sent, the microphone is released. */
  const pause = useCallback(async () => {
    setState("paused");
    await release();
  }, [release]);

  return { state, start, pause, resume: start, stop: pause };
}
