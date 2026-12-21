"use client";

import type { PadInput } from "@/lib/notes/pad-schema";
import type { AttemptResult, NotesReviewResult } from "@/lib/drills/types";

export class SubmitError extends Error {}

/** Sends a recording to be transcribed and scored. Throws SubmitError(code) on failure. */
export async function submitAttempt(input: {
  audio: Blob;
  drill: string;
  item: string;
  mode?: "interpret" | "repeat";
  pad?: PadInput | null;
}): Promise<AttemptResult> {
  const form = new FormData();
  form.set("audio", input.audio, "recording");
  form.set("drill", input.drill);
  form.set("item", input.item);
  form.set("mode", input.mode ?? "interpret");
  if (input.pad) form.set("pad", JSON.stringify(input.pad));
  const res = await fetch("/api/attempts", { method: "POST", body: form });
  const body = await res.json().catch(() => ({ error: "ai_failed" }));
  if (!res.ok) throw new SubmitError(body.error ?? "ai_failed");
  return body as AttemptResult;
}

export async function submitNotesReview(input: { images: Blob[]; item: string; source: "photo" | "pad" }): Promise<NotesReviewResult> {
  const form = new FormData();
  input.images.forEach((img, i) => form.append("images", img, `notes-${i}`));
  form.set("item", input.item);
  form.set("source", input.source);
  const res = await fetch("/api/notes/review", { method: "POST", body: form });
  const body = await res.json().catch(() => ({ error: "ai_failed" }));
  if (!res.ok) throw new SubmitError(body.error ?? "ai_failed");
  return body as NotesReviewResult;
}

/** Message key (under "drills.errors") for an error code. */
export function errorKey(err: unknown): "capReached" | "notConfigured" | "micDenied" | "failed" {
  const code = err instanceof Error ? err.message : String(err);
  if (code === "ai_cap_reached") return "capReached";
  if (code === "ai_not_configured") return "notConfigured";
  return "failed";
}
