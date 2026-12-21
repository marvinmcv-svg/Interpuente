import "server-only";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CAPTIONS_SCRIPT } from "@/content/captions-script";
import { looseNormalize } from "@/lib/drills/text";
import { TRANSLATE_LINE_PROMPT_VERSION, TRANSLATE_LINE_SYSTEM, translateLineUserPrompt } from "@/prompts/translate-line.v1";
import { claudeClient, claudeModel, estimateCostUsd, llmProvider } from "./claude";

export type TranslateInput = { text: string; from: "en" | "es"; to: "en" | "es" };
export type TranslateResult = { translation: string; costUsd: number; promptVersion: string };

export interface Translator {
  readonly paid: boolean;
  translate(input: TranslateInput): Promise<TranslateResult>;
}

const TranslationSchema = z.object({ translation: z.string() });

export class TranslateOutputError extends Error {}

class ClaudeTranslator implements Translator {
  readonly paid = true;
  async translate(input: TranslateInput): Promise<TranslateResult> {
    const client = claudeClient();
    let costUsd = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await client.beta.messages.parse({
        model: claudeModel(),
        max_tokens: 2000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(TranslationSchema) },
        system: TRANSLATE_LINE_SYSTEM,
        messages: [{ role: "user", content: translateLineUserPrompt(input) }],
      });
      costUsd += estimateCostUsd(response.model, response.usage);
      if (response.stop_reason === "refusal") throw new TranslateOutputError("refused");
      const parsed = TranslationSchema.safeParse(response.parsed_output);
      if (parsed.success) return { translation: parsed.data.translation.trim(), costUsd, promptVersion: TRANSLATE_LINE_PROMPT_VERSION };
    }
    throw new TranslateOutputError("The translator returned invalid output twice.");
  }
}

/** Mock: returns the scripted translation for scripted lines, otherwise a tagged echo. Free. */
class MockTranslator implements Translator {
  readonly paid = false;
  async translate({ text, to }: TranslateInput): Promise<TranslateResult> {
    const line = CAPTIONS_SCRIPT.find((l) => looseNormalize(l.text) === looseNormalize(text));
    return { translation: line ? line.translation : `[${to}] ${text}`, costUsd: 0, promptVersion: "mock" };
  }
}

export function getTranslator(): Translator {
  return llmProvider() === "claude" ? new ClaudeTranslator() : new MockTranslator();
}
