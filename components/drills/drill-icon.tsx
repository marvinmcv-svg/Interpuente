import {
  AudioLines,
  Brain,
  Camera,
  FileText,
  GitCompareArrows,
  MessagesSquare,
  NotebookPen,
  Pill,
  Scale,
  Shapes,
  Timer,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

export const DRILL_ICONS: Record<string, LucideIcon> = {
  ethics: Scale,
  shadowing: AudioLines,
  "speed-match": Timer,
  "false-friends": TriangleAlert,
  "catch-the-dose": Pill,
  "memory-span": Brain,
  "sight-translation": FileText,
  "record-replay": MessagesSquare,
  "symbol-drill": Shapes,
  "read-back": NotebookPen,
  "photo-review": Camera,
  "growing-segments": TrendingUp,
  "notes-vs-memory": GitCompareArrows,
};

/** Colored tile per drill family, Duolingo-style. */
export const DRILL_TONES: Record<string, string> = {
  ethics: "bg-secondary text-secondary-foreground [--press-shadow:var(--secondary-shadow)]",
  shadowing: "bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)]",
  "speed-match": "bg-xp text-[#4b3800] [--press-shadow:var(--xp-shadow)]",
  "false-friends": "bg-streak text-white [--press-shadow:#c87400]",
  "catch-the-dose": "bg-destructive text-white [--press-shadow:var(--destructive-shadow)]",
  "memory-span": "bg-[#ce82ff] text-white [--press-shadow:#a35ed6]",
  "sight-translation": "bg-secondary text-secondary-foreground [--press-shadow:var(--secondary-shadow)]",
  "record-replay": "bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)]",
};
