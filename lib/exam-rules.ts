/**
 * NBCMI-style mock exam rules, shared by server and client code.
 * Formats follow the master prompt (section 4.7); they are practice settings,
 * not an official description of the exam.
 */

export const EXAM_DOMAINS = ["medical_knowledge", "ethics", "roles_culture_legislation"] as const;
export type ExamDomain = (typeof EXAM_DOMAINS)[number];

export const WRITTEN_QUESTIONS = 51;
export const WRITTEN_MINUTES = 75;
export const WRITTEN_PASS = 75;
/** Answers that arrive this long after the deadline are still graded (network, slow devices). */
export const WRITTEN_GRACE_MS = 2 * 60_000;

export const ORAL_PASS = 70;
export const ORAL_VARIANTS = ["full", "short"] as const;
export type OralVariant = (typeof ORAL_VARIANTS)[number];
/** Full: 12 consecutive mini-scenarios + 2 sight translations. Short: a quick practice run. */
export const ORAL_SIZES: Record<OralVariant, { consecutive: number; sight: number }> = {
  full: { consecutive: 12, sight: 2 },
  short: { consecutive: 2, sight: 1 },
};
export const ORAL_SECTIONS = ["consecutive", "sight"] as const;

/** Attempt drill types used by the oral mock (stored in attempts.drill_type). */
export const ORAL_DRILLS = { consecutive: "oral-mock", sight: "oral-mock-sight" } as const;

/** Registration checklist items (labels live in the message files). */
export const CHECKLIST_ITEMS = ["id", "diploma", "photo", "course", "english", "fees", "oralWindow"] as const;
export type ChecklistItem = (typeof CHECKLIST_ITEMS)[number];
