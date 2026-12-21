import { and, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { withUser } from "@/db";
import { liveSessions, terms } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { decksFor } from "@/lib/drills/guard";
import { publishedTerms } from "@/lib/glossary";
import { SessionReview } from "./session-review";

export async function generateMetadata() {
  const t = await getTranslations("captions");
  return { title: t("reviewTitle") };
}

export default async function CaptionSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await withUser(user.id, async (tx) => {
    const [session] = await tx.select().from(liveSessions).where(and(eq(liveSessions.id, id), eq(liveSessions.userId, user.id)));
    if (!session) return null;
    const saved = session.savedTermIds.length
      ? await tx.select({ id: terms.id, english: terms.english, spanish: terms.spanish }).from(terms).where(inArray(terms.id, session.savedTermIds))
      : [];
    return { session, saved, glossary: await publishedTerms(tx) };
  });
  if (!data) notFound();
  const format = await getFormatter();
  const decks = await decksFor(user.id, user.profile.role === "admin");
  return (
    <SessionReview
      sessionId={data.session.id}
      when={format.dateTime(data.session.startedAt, { dateStyle: "medium", timeStyle: "short", timeZone: user.profile.timeZone })}
      lines={data.session.lines}
      saved={data.saved}
      glossary={data.glossary}
      decks={decks}
    />
  );
}
