import "server-only";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { DrillError } from "@/db/schema";
import {
  SCORE_ATTEMPT_PROMPT_VERSION,
  SCORE_ATTEMPT_SYSTEM,
  scoreAttemptUserPrompt,
} from "@/prompts/score-attempt.v1";
import { claudeClient, claudeModel, estimateCostUsd, llmProvider } from "./claude";

export const DrillErrorSchema = z.object({
  type: z.enum(["omission", "addition", "substitution", "register"]),
  source_span: z.string(),
  learner_span: z.string(),
  note: z.string(),
});

/** What the scorer must return. Validated with Zod; one retry on invalid output. */
export const ScoreSchema = z.object({
  score: z.number().min(0).max(100),
  errors: z.array(DrillErrorSchema),
});

export type ScoreInput = {
  mode: "interpret" | "repeat";
  source: string;
  sourceLang: "en" | "es";
  reference: string;
  targetLang: "en" | "es";
  transcript: string;
};
export type ScoreResult = {
  score: number;
  errors: DrillError[];
  costUsd: number;
  promptVersion: string;
};

export interface Scorer {
  readonly paid: boolean;
  score(input: ScoreInput): Promise<ScoreResult>;
}

export class ScoreOutputError extends Error {}

class ClaudeScorer implements Scorer {
  readonly paid = true;
  async score(input: ScoreInput): Promise<ScoreResult> {
    const client = claudeClient();
    let costUsd = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await client.beta.messages.parse({
        model: claudeModel(),
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(ScoreSchema) },
        system: SCORE_ATTEMPT_SYSTEM,
        messages: [{ role: "user", content: scoreAttemptUserPrompt(input) }],
      });
      costUsd += estimateCostUsd(response.model, response.usage);
      if (response.stop_reason === "refusal") throw new ScoreOutputError("refused");
      const parsed = ScoreSchema.safeParse(response.parsed_output);
      if (parsed.success) {
        return {
          score: Math.round(parsed.data.score),
          errors: parsed.data.errors,
          costUsd,
          promptVersion: SCORE_ATTEMPT_PROMPT_VERSION,
        };
      }
    }
    throw new ScoreOutputError("The scorer returned invalid output twice.");
  }
}

// ---------- Deterministic word-level scorer (mock) ----------

const tokenize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%.°]+/gu, " ")
    .replace(/(?<!\d)\.|\.(?!\d)/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/**
 * Compares the transcript with the expected text word by word (longest common
 * subsequence). Gaps become omissions, extras become additions, and a gap with
 * extras in the same place becomes a substitution. No network, no cost.
 */
export function diffScore(expected: string, transcript: string): { score: number; errors: DrillError[] } {
  const a = tokenize(expected);
  const b = tokenize(transcript);
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);

  const errors: DrillError[] = [];
  let i = 0;
  let j = 0;
  let missing: string[] = [];
  let extra: string[] = [];
  const flush = () => {
    if (missing.length && extra.length) {
      errors.push({ type: "substitution", source_span: missing.join(" "), learner_span: extra.join(" "), note: "Check this wording against the reference." });
    } else if (missing.length) {
      errors.push({ type: "omission", source_span: missing.join(" "), learner_span: "", note: "This part is missing." });
    } else if (extra.length) {
      errors.push({ type: "addition", source_span: "", learner_span: extra.join(" "), note: "This is not in the source." });
    }
    missing = [];
    extra = [];
  };
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      flush();
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && dp[i + 1]![j]! >= dp[i]![j + 1]!)) {
      missing.push(a[i++]!);
    } else {
      extra.push(b[j++]!);
    }
  }
  flush();
  const matched = dp[0]![0]!;
  const additions = errors.filter((e) => e.type === "addition").reduce((n, e) => n + e.learner_span.split(" ").length, 0);
  const score = a.length === 0 ? 0 : Math.max(0, Math.round((100 * matched) / a.length - additions * 3));
  return { score, errors };
}

class MockScorer implements Scorer {
  readonly paid = false;
  async score(input: ScoreInput): Promise<ScoreResult> {
    const expected = input.mode === "repeat" ? input.source : input.reference;
    return { ...diffScore(expected, input.transcript), costUsd: 0, promptVersion: "mock" };
  }
}

export function getScorer(): Scorer {
  return llmProvider() === "claude" ? new ClaudeScorer() : new MockScorer();
}
