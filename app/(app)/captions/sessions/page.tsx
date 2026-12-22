import { desc, eq, sql } from "drizzle-orm";
import { Captions, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/empty-state";
import { PracticeBanner } from "@/components/practice-banner";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { liveSessions } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("captions");
  return { title: t("sessionsTitle") };
}

export default async function CaptionSessionsPage() {
  const user = await requireUser();
  const t = await getTranslations("captions");
  const format = await getFormatter();
  const rows = await withUser(user.id, (tx) =>
    tx
      .select({
        id: liveSessions.id,
        startedAt: liveSessions.startedAt,
        lines: sql<number>`jsonb_array_length(${liveSessions.lines})`,
        difficult: sql<number>`(select count(*) from jsonb_array_elements(${liveSessions.lines}) l where (l->>'difficult')::boolean)`,
        saved: sql<number>`jsonb_array_length(${liveSessions.savedTermIds})`,
      })
      .from(liveSessions)
      .where(eq(liveSessions.userId, user.id))
      .orderBy(desc(liveSessions.startedAt))
      .limit(100),
  );
  return (
    <div className="flex flex-col gap-5">
      <PracticeBanner />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">{t("sessionsTitle")}</h1>
          <p className="font-semibold text-muted-foreground">{t("sessionsSubtitle")}</p>
        </div>
        <Link href="/captions" className={buttonVariants()}>
          <Captions className="size-4" aria-hidden /> {t("newSession")}
        </Link>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Captions} title={t("noSessions")} />
      ) : (
        <ul className="flex flex-col gap-2" data-testid="session-list">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/captions/sessions/${r.id}`} className="tile flex items-center gap-3 p-4 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
                <Captions className="size-6 text-secondary" aria-hidden />
                <span className="flex flex-1 flex-col">
                  <span className="font-black">
                    {format.dateTime(r.startedAt, { dateStyle: "medium", timeStyle: "short", timeZone: user.profile.timeZone })}
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">
                    {t("sessionMeta", { lines: Number(r.lines), difficult: Number(r.difficult), saved: Number(r.saved) })}
                  </span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
