import { X } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { FeedbackButton } from "@/components/feedback-button";
import { PracticeBanner } from "@/components/practice-banner";

/** Lesson-style frame for drills: close button, progress bar, practice banner on mic screens. */
export function DrillFrame({
  title,
  progress,
  mic,
  closeHref = "/practice",
  children,
  wide = false,
}: {
  title: string;
  progress?: number;
  mic: boolean;
  closeHref?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const t = useTranslations("drills");
  return (
    <>
      {mic && <PracticeBanner />}
      <main className={`mx-auto flex w-full flex-1 flex-col px-4 pt-4 ${wide ? "max-w-6xl" : "max-w-2xl"}`}>
        <div className="flex items-center gap-3">
          <Link
            href={closeHref}
            aria-label={t("close")}
            className="rounded-xl p-2 text-muted-foreground outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40"
          >
            <X className="size-7" aria-hidden />
          </Link>
          {progress !== undefined ? (
            <div
              role="progressbar"
              aria-label={title}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              className="h-4 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${Math.max(4, progress * 100)}%` }}
              />
            </div>
          ) : (
            <h1 className="flex-1 truncate text-lg font-black">{title}</h1>
          )}
          <FeedbackButton />
        </div>
        {children}
      </main>
    </>
  );
}
