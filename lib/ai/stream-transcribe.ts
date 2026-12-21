import "server-only";
import { CAPTIONS_SCRIPT } from "@/content/captions-script";
import { sttProvider } from "./transcribe";
import { AiNotConfiguredError } from "./usage";

/**
 * Streaming speech-to-text for live captions. The browser records short,
 * self-contained audio chunks and sends them in order; the adapter turns each
 * chunk into zero or more caption segments, detecting English or Spanish.
 */
export type CaptionChunk = {
  /** Live session the chunk belongs to (providers may keep context per session). */
  sessionId: string;
  /** 0-based position of the chunk in the session. */
  seq: number;
  audio: Uint8Array;
  mimeType: string;
};
export type CaptionSegment = { text: string; language: "en" | "es" | null };
export type CaptionChunkResult = { segments: CaptionSegment[]; costUsd: number };

export interface CaptionTranscriber {
  readonly paid: boolean;
  transcribeChunk(chunk: CaptionChunk): Promise<CaptionChunkResult>;
}

/**
 * Mock: "hears" the scripted visit in content/captions-script.ts, one line per
 * chunk, then silence. Ignores the audio itself (except that empty audio is silence).
 */
class MockCaptionTranscriber implements CaptionTranscriber {
  readonly paid = false;
  async transcribeChunk({ seq, audio }: CaptionChunk): Promise<CaptionChunkResult> {
    const line = CAPTIONS_SCRIPT[seq];
    if (!line || audio.byteLength === 0) return { segments: [], costUsd: 0 };
    return { segments: [{ text: line.text, language: line.language }], costUsd: 0 };
  }
}

export function getCaptionTranscriber(): CaptionTranscriber {
  const provider = sttProvider();
  if (provider === "mock") return new MockCaptionTranscriber();
  // TODO(marvin): choose the speech-to-text provider (open decision). Its adapter must
  // implement CaptionTranscriber, with English/Spanish language detection per segment.
  throw new AiNotConfiguredError(`STT provider "${provider}" has no streaming adapter yet`);
}
