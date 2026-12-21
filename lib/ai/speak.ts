import "server-only";
import { AiNotConfiguredError } from "./usage";

/** Text-to-speech. Provider chosen with TTS_PROVIDER. */
export type SpeakInput = { text: string; language: "en" | "es" };
export type SpeakResult = { audio: Uint8Array; mimeType: string; costUsd: number };

export interface Speaker {
  readonly paid: boolean;
  synthesize(input: SpeakInput): Promise<SpeakResult>;
}

/**
 * Mock voice for tests and local development: a soft two-tone hum whose length
 * follows the text (about 0.4 s per word), so timing-dependent features such
 * as synced note playback behave realistically. The text is always shown as a
 * caption next to the player.
 */
class MockSpeaker implements Speaker {
  readonly paid = false;
  async synthesize({ text }: SpeakInput): Promise<SpeakResult> {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const seconds = Math.min(30, Math.max(1, words * 0.4));
    return { audio: toneWav(seconds), mimeType: "audio/wav", costUsd: 0 };
  }
}

/** 16-bit mono PCM WAV at 8 kHz. */
function toneWav(seconds: number): Uint8Array {
  const rate = 8000;
  const samples = Math.round(seconds * rate);
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const t = i / rate;
    // Alternate two pitches every 0.4 s ("syllables"), with a gentle envelope.
    const freq = Math.floor(t / 0.4) % 2 === 0 ? 220 : 277;
    const env = Math.sin(Math.PI * ((t % 0.4) / 0.4));
    v.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * freq * t) * env * 3000), true);
  }
  return new Uint8Array(buf);
}

export function ttsProvider(): string {
  return process.env.TTS_PROVIDER || "mock";
}

export function getSpeaker(): Speaker {
  const provider = ttsProvider();
  if (provider === "mock") return new MockSpeaker();
  // TODO(marvin): choose the text-to-speech provider (open decision); add its adapter here.
  throw new AiNotConfiguredError(`TTS provider "${provider}" has no adapter yet`);
}
