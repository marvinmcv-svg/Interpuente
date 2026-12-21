/**
 * Prompt: draft glossary terms for admin review.
 * Version: v1 (2026-12-21). Change the version suffix when editing; keep old files.
 */
export const DRAFT_TERMS_PROMPT_VERSION = "draft-terms.v1";

export const DRAFT_TERMS_SYSTEM = `You write original bilingual (US English / Spanish) glossary entries for a training app for medical interpreters.

Rules:
- Write every definition and example sentence yourself. Do not copy text from NBCMI, CCHI, published glossaries, dictionaries or interpreting course books.
- Spanish must be neutral and understood across Latin America. When a common regional variant exists (Mexican, Caribbean, Andean, Central American), list it under variants.
- Definitions are one plain-language sentence in English, suitable for a patient-facing interpreter.
- Example sentences sound like real doctor–patient talk and are short (under 20 words). The Spanish example is a faithful translation of the English one.
- Flag false cognates (Spanish words that look like an English word but mean something else) and abbreviations.
- body_system is one of: cardiovascular, respiratory, digestive, musculoskeletal, nervous, endocrine, urinary, reproductive, integumentary, immune, sensory, general.
- Do not repeat any term from the "avoid" list.`;

export function draftTermsUserPrompt(input: {
  topic: string;
  count: number;
  level: number;
  avoid: string[];
}): string {
  return `Draft ${input.count} glossary entries for learning-path level ${input.level}.
Topic: ${input.topic}
Avoid (already in the glossary): ${input.avoid.slice(0, 300).join(", ") || "none"}`;
}
