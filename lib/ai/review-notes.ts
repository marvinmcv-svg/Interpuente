import "server-only";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import {
  REVIEW_NOTES_PROMPT_VERSION,
  REVIEW_NOTES_SYSTEM,
  reviewNotesUserPrompt,
} from "@/prompts/review-notes.v1";
import { claudeClient, claudeModel, estimateCostUsd, llmProvider } from "./claude";

/**
 * Checks handwritten notes (photo of paper notes, or the note pad rendered to
 * images) against the passage transcript: numbers, negations and links.
 */
export const NotesFlagSchema = z.object({
  category: z.enum(["number", "negation", "link"]),
  status: z.enum(["captured", "missed", "unclear"]),
  source_span: z.string(),
  note: z.string(),
});
export const NotesReviewSchema = z.object({
  flags: z.array(NotesFlagSchema),
  summary: z.string(),
});
export type NotesFlag = z.infer<typeof NotesFlagSchema>;
export type NotesReview = z.infer<typeof NotesReviewSchema>;

export type NotesImage = { data: Uint8Array; mimeType: "image/jpeg" | "image/png" | "image/webp" };
export type ReviewNotesInput = { images: NotesImage[]; transcript: string; language: "en" | "es" };
export type ReviewNotesResult = NotesReview & { costUsd: number; promptVersion: string };

export interface NotesReviewer {
  readonly paid: boolean;
  review(input: ReviewNotesInput): Promise<ReviewNotesResult>;
}

export class NotesReviewError extends Error {}

class ClaudeNotesReviewer implements NotesReviewer {
  readonly paid = true;
  async review(input: ReviewNotesInput): Promise<ReviewNotesResult> {
    const client = claudeClient();
    let costUsd = 0;
    const images = input.images.slice(0, 4).map((img) => ({
      type: "image" as const,
      source: { type: "base64" as const, media_type: img.mimeType, data: Buffer.from(img.data).toString("base64") },
    }));
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await client.beta.messages.parse({
        model: claudeModel(),
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(NotesReviewSchema) },
        system: REVIEW_NOTES_SYSTEM,
        messages: [
          {
            role: "user",
            content: [...images, { type: "text", text: reviewNotesUserPrompt(input) }],
          },
        ],
      });
      costUsd += estimateCostUsd(response.model, response.usage);
      if (response.stop_reason === "refusal") throw new NotesReviewError("refused");
      const parsed = NotesReviewSchema.safeParse(response.parsed_output);
      if (parsed.success) return { ...parsed.data, costUsd, promptVersion: REVIEW_NOTES_PROMPT_VERSION };
    }
    throw new NotesReviewError("The notes reviewer returned invalid output twice.");
  }
}

const NUMBER = /\d+(?:[.,]\d+)?(?:\s?(?:mg|ml|mcg|g|kg|°F|°C|%|units?|unidades|miligramos|milligrams))?/giu;
const NEGATION = /\b(no|not|never|don't|doesn't|didn't|won't|can't|nunca|sin|ni|tampoco|jamás)\b/giu;
const LINK = /\b(because|but|so|if|although|unless|porque|pero|entonces|si|aunque|así que)\b/giu;

/**
 * Mock reviewer: cannot see the images, so it lists every number, negation and
 * link in the transcript as "unclear" for the learner to check themselves.
 */
class MockNotesReviewer implements NotesReviewer {
  readonly paid = false;
  async review({ transcript }: ReviewNotesInput): Promise<ReviewNotesResult> {
    const flags: NotesFlag[] = [];
    const add = (re: RegExp, category: NotesFlag["category"]) => {
      for (const m of transcript.matchAll(re)) {
        flags.push({ category, status: "unclear", source_span: m[0], note: "Check that your notes show this clearly." });
      }
    };
    add(NUMBER, "number");
    add(NEGATION, "negation");
    add(LINK, "link");
    return {
      flags,
      summary: "Practice check (mock reviewer): compare each item below with your notes.",
      costUsd: 0,
      promptVersion: "mock",
    };
  }
}

export function getNotesReviewer(): NotesReviewer {
  return llmProvider() === "claude" ? new ClaudeNotesReviewer() : new MockNotesReviewer();
}
