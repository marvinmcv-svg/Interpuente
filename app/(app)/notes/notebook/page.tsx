import { desc, eq } from "drizzle-orm";
import { ChevronRight, NotebookTabs } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { notePads } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notebook");
  return { title: t("title") };
}

export default async function NotebookPage() {
  const user = await requireUser();
  const t = await getTranslations();
  const format = await getFormatter();
  const pads = await withUser(user.id, (tx) =>
    tx
      .select({ id: notePads.id, createdAt: notePads.createdAt, drillType: notePads.drillType, mode: notePads.mode, pageCount: notePads.pageCount })
      .from(notePads)
      .where(eq(notePads.userId, user.id))
      .orderBy(desc(notePads.createdAt))
      .limit(100),
  );
  // Group by day.
  const days = new Map<string, typeof pads>();
  for (const p of pads) {
    const day = format.dateTime(p.createdAt, { dateStyle: "full", timeZone: user.profile.timeZone });
    days.set(day, [...(days.get(day) ?? []), p]);
  }
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-black">{t("notebook.title")}</h1>
        <p className="font-semibold text-muted-foreground">{t("notebook.subtitle")}</p>
      </div>
      {pads.length === 0 ? (
        <EmptyState icon={NotebookTabs} title={t("notebook.empty")}>
          <Link href="/notes/pad" className={buttonVariants({ variant: "secondary" })}>
            {t("pad.title")}
          </Link>
        </EmptyState>
      ) : (
        [...days].map(([day, list]) => (
          <section key={day} className="flex flex-col gap-2">
            <h2 className="text-sm font-black uppercase tracking-wide text-muted-foreground">{day}</h2>
            <ul className="flex flex-col gap-2" data-testid="notebook-list">
              {list.map((p) => (
                <li key={p.id}>
                  <Link href={`/notes/notebook/${p.id}`} className="tile flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
                    <NotebookTabs className="size-6 text-secondary" aria-hidden />
                    <span className="flex flex-1 flex-col">
                      <span className="font-black">{p.drillType ? t(`drillNames.${p.drillType}`) : t("notebook.freePractice")}</span>
                      <span className="text-sm font-semibold text-muted-foreground">
                        {format.dateTime(p.createdAt, { timeStyle: "short", timeZone: user.profile.timeZone })} · {t("notebook.pages", { count: p.pageCount })}
                        {p.mode === "exam" ? ` · ${t("notebook.exam")}` : ""}
                      </span>
                    </span>
                    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
