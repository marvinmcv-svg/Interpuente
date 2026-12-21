"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AudioState = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

/**
 * Loads and plays the text-to-speech audio for a practice item
 * (GET /api/speak?item=…). `onStart` fires when playback actually begins, with
 * the performance.now() timestamp, so the note pad can sync strokes to it.
 */
export function useItemAudio(item: string | null, opts: { onStart?: (at: number) => void; onEnd?: () => void } = {}) {
  const [state, setState] = useState<AudioState>("idle");
  const [plays, setPlays] = useState(0);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  // Reset when the item changes.
  useEffect(() => {
    setState("idle");
    setPlays(0);
    setErrorCode(null);
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    };
  }, [item]);

  const load = useCallback(async () => {
    if (!item) return null;
    if (audioRef.current) return audioRef.current;
    const res = await fetch(`/api/speak?item=${encodeURIComponent(item)}`);
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? "ai_failed");
    }
    const url = URL.createObjectURL(await res.blob());
    urlRef.current = url;
    const audio = new Audio(url);
    audio.onplay = () => {
      setState("playing");
      optsRef.current.onStart?.(performance.now() - audio.currentTime * 1000);
    };
    audio.onpause = () => setState((s) => (s === "playing" ? "paused" : s));
    audio.onended = () => {
      setState("ended");
      optsRef.current.onEnd?.();
    };
    audioRef.current = audio;
    return audio;
  }, [item]);

  const play = useCallback(async () => {
    try {
      setState("loading");
      const audio = await load();
      if (!audio) return;
      audio.currentTime = 0;
      setPlays((n) => n + 1);
      await audio.play();
    } catch (err) {
      setErrorCode(err instanceof Error ? err.message : "ai_failed");
      setState("error");
    }
  }, [load]);

  const stop = useCallback(() => audioRef.current?.pause(), []);

  return { state, plays, play, stop, errorCode, audio: audioRef };
}
