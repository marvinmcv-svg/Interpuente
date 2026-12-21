import type { DrillError } from "@/db/schema";

/** JSON returned by POST /api/attempts. */
export type AttemptResult = {
  attemptId: string;
  padId: string | null;
  xp: number;
  score: number;
  errors: DrillError[];
  transcript: string;
  source: string;
  sourceLang: "en" | "es";
  expected: string;
  expectedLang: "en" | "es";
  recordingUrl: string | null;
  weakTerms: { id: string; english: string; spanish: string }[];
  sourceTerms: { id: string; english: string; spanish: string }[];
};

export type NotesReviewResult = {
  attemptId: string;
  xp: number;
  score: number | null;
  summary: string;
  flags: { category: "number" | "negation" | "link"; status: "captured" | "missed" | "unclear"; source_span: string; note: string }[];
};
