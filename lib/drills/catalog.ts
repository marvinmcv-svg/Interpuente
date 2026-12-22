/**
 * The drills and games from the master prompt (section 4.3) and the
 * note-taking exercises (4.4). Shared by server and client code.
 */

export type DrillId =
  | "ethics"
  | "shadowing"
  | "speed-match"
  | "false-friends"
  | "catch-the-dose"
  | "memory-span"
  | "sight-translation"
  | "record-replay";

export type NotesExerciseId =
  | "symbol-drill"
  | "read-back"
  | "photo-review"
  | "growing-segments"
  | "notes-vs-memory";

export type DrillDef = {
  id: DrillId;
  /** Recommended levels; a drill unlocks when the learner reaches `levels[0]`. */
  levels: [number, number];
  /** Uses the microphone (shows the practice-only banner). */
  mic: boolean;
};

export const DRILLS: DrillDef[] = [
  { id: "ethics", levels: [1, 1], mic: false },
  { id: "shadowing", levels: [1, 3], mic: true },
  { id: "speed-match", levels: [2, 2], mic: false },
  { id: "false-friends", levels: [2, 2], mic: false },
  { id: "catch-the-dose", levels: [2, 4], mic: false },
  { id: "memory-span", levels: [3, 4], mic: true },
  { id: "sight-translation", levels: [3, 5], mic: true },
  { id: "record-replay", levels: [4, 5], mic: true },
];

export const NOTES_EXERCISES: { id: NotesExerciseId; mic: boolean }[] = [
  { id: "symbol-drill", mic: false },
  { id: "read-back", mic: true },
  { id: "photo-review", mic: false },
  { id: "growing-segments", mic: true },
  { id: "notes-vs-memory", mic: true },
];

/** Every value stored in attempts.drill_type. */
export const ATTEMPT_TYPES = [
  ...DRILLS.map((d) => d.id),
  ...NOTES_EXERCISES.map((e) => e.id),
  "notes-check",
  "notes-vs-memory-memory",
  "notes-vs-memory-notes",
  "oral-mock",
  "oral-mock-sight",
] as const;

export function drillById(id: string): DrillDef | undefined {
  return DRILLS.find((d) => d.id === id);
}

export function isDrillUnlocked(drill: DrillDef, level: number): boolean {
  return level >= drill.levels[0];
}

/** XP for one attempt: 5 for showing up, up to 10 more for accuracy. */
export function xpFor(score: number | null): number {
  return 5 + Math.round(Math.max(0, Math.min(100, score ?? 0)) / 10);
}

export const PASS_MARK = 80;
export const MAX_LEVEL = 5;
