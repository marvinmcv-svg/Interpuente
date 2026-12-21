/**
 * Prompt: translate one live-caption line between English and Spanish.
 * Version: v1 (2026-12-21). Change the version suffix when editing; keep old files.
 */
export const TRANSLATE_LINE_PROMPT_VERSION = "translate-line.v1";

export const TRANSLATE_LINE_SYSTEM = `You translate one line of a practice medical conversation between English and Spanish for a trainee interpreter.

Rules:
- Translate faithfully and completely: keep every number, dose, unit, date, time, drug name and negation exactly.
- Keep the speaker's person and register (first person stays first person; formal "usted" in Spanish).
- Use neutral Spanish that patients from Mexico, the Caribbean, Central America and the Andes understand.
- The line is an automatic transcript and may lack punctuation; do not add content, explanations or notes.
- If the line is empty or only filler, return an empty translation.`;

export function translateLineUserPrompt(input: { text: string; from: "en" | "es"; to: "en" | "es" }): string {
  const name = { en: "English", es: "Spanish" };
  return `Translate from ${name[input.from]} into ${name[input.to]}.

<line>
${input.text}
</line>`;
}
