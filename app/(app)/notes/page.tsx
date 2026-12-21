import { BookOpen, NotebookTabs, PenLine, Shapes } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { DRILL_ICONS } from "@/components/drills/drill-icon";
import { LESSONS } from "@/content/notes-course";
import { NOTES_EXERCISES } from "@/lib/drills/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notes");
  return { title: t("title") };
}

export default async function NotesPage() {
  const t = await getTranslations();
  const locale = (await getLocale()) as "en" | "es";
  const tools = [
    { href: "/notes/pad", icon: PenLine, key: "pad", tone: "bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)]" },
    { href: "/notes/notebook", icon: NotebookTabs, key: "notebook", tone: "bg-secondary text-secondary-foreground [--press-shadow:var(--secondary-shadow)]" },
    { href: "/notes/symbols", icon: Shapes, key: "symbols", tone: "bg-[#ce82ff] text-white [--press-shadow:#a35ed6]" },
  ] as const;
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-black">{t("notes.title")}</h1>
        <p className="font-semibold text-muted-foreground">{t("notes.subtitle")}</p>
      </div>

      <nav aria-label={t("notes.toolsTitle")} className="grid grid-cols-3 gap-3">
        {tools.map(({ href, icon: Icon, key, tone }) => (
          <Link key={key} href={href} className="tile flex flex-col items-center gap-2 p-4 text-center outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
            <span className={`press flex size-14 items-center justify-center rounded-2xl ${tone}`}>
              <Icon className="size-7" aria-hidden />
            </span>
            <span className="text-sm font-black">{t(`notes.tools.${key}`)}</span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="lessons-title" className="flex flex-col gap-3">
        <h2 id="lessons-title" className="flex items-center gap-2 text-xl font-black">
          <BookOpen className="size-6 text-secondary" aria-hidden /> {t("notes.lessonsTitle")}
        </h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {LESSONS.map((l) => (
            <li key={l.slug}>
              <Link href={`/notes/lessons/${l.slug}`} className="tile flex gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary-soft font-black text-secondary-shadow dark:text-secondary">
                  {l.number}
                </span>
                <span className="flex flex-col">
                  <span className="font-black">{l.title[locale]}</span>
                  <span className="text-sm font-semibold text-muted-foreground">{l.summary[locale]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="exercises-title" className="flex flex-col gap-3">
        <h2 id="exercises-title" className="text-xl font-black">{t("notes.exercisesTitle")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {NOTES_EXERCISES.map((e) => {
            const Icon = DRILL_ICONS[e.id]!;
            return (
              <li key={e.id}>
                <Link href={`/notes/exercises/${e.id}`} className="tile flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
                  <span className="press flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground [--press-shadow:var(--primary-shadow)]">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <span className="flex flex-col">
                    <span className="font-black">{t(`drillNames.${e.id}`)}</span>
                    <span className="text-sm font-semibold text-muted-foreground">{t(`drillBlurbs.${e.id}`)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
