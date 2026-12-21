import { BookOpen, Check, Languages, Lock, MessagesSquare, ScrollText, Trophy } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";

const ICONS = [BookOpen, Languages, ScrollText, MessagesSquare, Trophy];
// Horizontal offsets for the winding path (in rem), repeating.
const OFFSETS = [0, -3.5, -1.5, 2, 3.5];

export type PathLevel = { level: number; deckId: string | null };

export async function LearningPath({ current, levels }: { current: number; levels: PathLevel[] }) {
  const t = await getTranslations();
  return (
    <ol aria-label={t("home.pathLabel")} className="flex flex-col items-center gap-7 py-4">
      {levels.map(({ level, deckId }, i) => {
        const Icon = ICONS[i] ?? BookOpen;
        const status = level < current ? "done" : level === current ? "current" : "locked";
        const name = t(`levels.${level}.name` as "levels.1.name");
        const node = (
          <span
            className={cn(
              "press relative flex size-20 items-center justify-center rounded-full",
              status === "locked"
                ? "bg-level-locked text-muted-foreground [--press-shadow:var(--level-locked-shadow)]"
                : "bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)]",
              status === "current" && "ring-8 ring-primary/20",
            )}
            style={{ boxShadow: "0 7px 0 0 var(--press-shadow)" }}
          >
            {status === "locked" ? (
              <Lock className="size-8" aria-hidden />
            ) : status === "done" ? (
              <Check className="size-10" strokeWidth={3} aria-hidden />
            ) : (
              <Icon className="size-9" aria-hidden />
            )}
          </span>
        );
        return (
          <li
            key={level}
            className="flex flex-col items-center gap-2"
            style={{ transform: `translateX(${OFFSETS[i % OFFSETS.length]}rem)` }}
          >
            {status === "current" && (
              <span className="animate-bounce rounded-xl border-2 border-border bg-card px-3 py-1 text-xs font-black uppercase tracking-wide text-primary motion-reduce:animate-none">
                {t("home.current")}
              </span>
            )}
            {status !== "locked" && deckId ? (
              <Link
                href={`/review?deck=${deckId}`}
                aria-label={`${t("home.unit", { level })}: ${name}. ${t("home.studyLevelDeck", { level })}`}
                className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
              >
                {node}
              </Link>
            ) : (
              <span
                role="img"
                aria-label={`${t("home.unit", { level })}: ${name}. ${
                  status === "locked" ? t("home.lockedHint", { level: level - 1 }) : ""
                }`}
              >
                {node}
              </span>
            )}
            <span className={cn("text-center text-sm font-extrabold", status === "locked" && "text-muted-foreground")}>
              {name}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
