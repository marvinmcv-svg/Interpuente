import { ArrowLeft, ArrowRight, Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { LESSONS, lessonBySlug } from "@/content/notes-course";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const locale = (await getLocale()) as "en" | "es";
  const lesson = lessonBySlug((await params).slug);
  return { title: lesson?.title[locale] };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const lesson = lessonBySlug((await params).slug);
  if (!lesson) notFound();
  const t = await getTranslations("notes");
  const locale = (await getLocale()) as "en" | "es";
  const next = LESSONS.find((l) => l.number === lesson.number + 1);
  return (
    <article className="flex flex-col gap-5">
      <Link href="/notes" className="inline-flex items-center gap-1 text-sm font-extrabold text-secondary">
        <ArrowLeft className="size-4" aria-hidden /> {t("title")}
      </Link>
      <header>
        <p className="text-sm font-black uppercase tracking-wide text-muted-foreground">{t("lessonNumber", { n: lesson.number })}</p>
        <h1 className="text-3xl font-black">{lesson.title[locale]}</h1>
        <p className="mt-1 text-lg font-semibold text-muted-foreground">{lesson.summary[locale]}</p>
      </header>
      {lesson.body[locale].map((p, i) => (
        <p key={i} className="text-lg leading-relaxed">
          {p}
        </p>
      ))}
      <section className="grid gap-3 md:grid-cols-2" aria-label={t("example")}>
        <div className="tile p-4">
          <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-muted-foreground">{t("exampleSource")}</h2>
          <p className="font-semibold leading-relaxed">{lesson.example.source}</p>
        </div>
        <div className="tile bg-[#fffdf7] p-4 text-[#1f2a30] dark:bg-[#fffdf7]">
          <h2 className="mb-2 text-xs font-black uppercase tracking-wide text-[#5b6770]">{t("exampleNotes")}</h2>
          <pre className="whitespace-pre-wrap font-mono text-lg font-bold leading-snug">{lesson.example.notes}</pre>
        </div>
      </section>
      <aside className="flex gap-3 rounded-2xl bg-xp/20 p-4">
        <Lightbulb className="size-6 shrink-0 text-xp-shadow dark:text-xp" aria-hidden />
        <p className="font-semibold">{lesson.tip[locale]}</p>
      </aside>
      <div className="flex flex-wrap gap-3">
        <Link href="/notes/pad" className={buttonVariants({ variant: "secondary" })}>
          {t("tryOnPad")}
        </Link>
        {next && (
          <Link href={`/notes/lessons/${next.slug}`} className={buttonVariants()}>
            {t("nextLesson")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
    </article>
  );
}
