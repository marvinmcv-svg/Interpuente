import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** Default model for drafting, translation and scoring. Override with CLAUDE_MODEL. */
export const DEFAULT_CLAUDE_MODEL = "claude-opus-5-5";

export function claudeModel(): string {
  return process.env.CLAUDE_MODEL || DEFAULT_CLAUDE_MODEL;
}

let client: Anthropic | null = null;
export function claudeClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  client ??= new Anthropic();
  return client;
}

/**
 * USD per million tokens (Anthropic first-party list prices, Nov 2026).
 * Used only to estimate spend for the per-user monthly cap.
 * TODO(marvin): confirm against current pricing before launch.
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25 },
};

export function estimateCostUsd(
  model: string,
  usage: { input_tokens: number; output_tokens: number },
): number {
  // Unknown model: price as the most expensive listed one so the cap stays safe.
  const p = PRICES[model] ?? { input: 5, output: 25 };
  return (usage.input_tokens * p.input + usage.output_tokens * p.output) / 1_000_000;
}

/** Which implementation the Claude-backed adapters use: "claude" or "mock". */
export function llmProvider(): "claude" | "mock" {
  return process.env.LLM_PROVIDER === "claude" ? "claude" : "mock";
}
