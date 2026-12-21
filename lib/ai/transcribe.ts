import "server-only";
import { AiNotConfiguredError } from "./usage";

/** Speech-to-text for drills (one recording at a time). Provider chosen with STT_PROVIDER. Live captions use stream-transcribe.ts. */
export type TranscribeInput = {
  audio: Uint8Array;
  mimeType: string;
  language: "en" | "es";
  /**
   * Used ONLY by the mock transcriber, to simulate what the learner said.
   * Real providers never receive it (it would bias the transcript toward the answer).
   */
  mockScript?: string;
};
export type TranscribeResult = { text: string; costUsd: number };

export interface Transcriber {
  readonly paid: boolean;
  readonly isMock: boolean;
  transcribe(input: TranscribeInput): Promise<TranscribeResult>;
}

/**
 * Deterministic mock: "hears" the expected answer with one word left out, so
 * scoring and error highlighting always have something to show. Empty audio
 * gives an empty transcript.
 */
class MockTranscriber implements Transcriber {
  readonly paid = false;
  readonly isMock = true;
  async transcribe({ audio, mockScript }: TranscribeInput): Promise<TranscribeResult> {
    if (audio.byteLength === 0 || !mockScript) return { text: "", costUsd: 0 };
    const words = mockScript.trim().split(/\s+/);
    if (words.length > 4) words.splice(Math.floor(words.length / 2), 1);
    return { text: words.join(" "), costUsd: 0 };
  }
}

export function sttProvider(): string {
  return process.env.STT_PROVIDER || "mock";
}

export function getTranscriber(): Transcriber {
  const provider = sttProvider();
  if (provider === "mock") return new MockTranscriber();
  // TODO(marvin): choose the speech-to-text provider (open decision); add its adapter here.
  throw new AiNotConfiguredError(`STT provider "${provider}" has no adapter yet`);
}
