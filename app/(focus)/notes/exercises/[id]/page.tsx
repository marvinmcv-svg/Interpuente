import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GROWING_SEGMENTS } from "@/content/drills";
import { withUser } from "@/db";
import { symbols } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { NOTES_EXERCISES } from "@/lib/drills/catalog";
import { decksFor } from "@/lib/drills/guard";
import { GrowingSegments, NotesVsMemory, ReadBack } from "./segment-exercises";
import { PhotoReview } from "./photo-review";
import { SymbolDrill } from "./symbol-drill";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("drillNames");
  const { id } = await params;
  return { title: NOTES_EXERCISES.some((e) => e.id === id) ? t(id) : undefined };
}

export const dynamic = "force-dynamic";

/** Segments as sent to the browser (the reference translation stays on the server). */
const SEGMENTS = GROWING_SEGMENTS.map(({ id, language, text, seconds }) => ({ id, language, text, seconds }));

export default async function NotesExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!NOTES_EXERCISES.some((e) => e.id === id)) notFound();

  if (id === "symbol-drill") {
    const rows = await withUser(user.id, (tx) =>
      tx
        .select({ id: symbols.id, meaning: symbols.meaning, strokes: symbols.strokes, due: symbols.due })
        .from(symbols)
        .where(eq(symbols.userId, user.id))
        .orderBy(asc(symbols.due)),
    );
    const now = new Date();
    const due = rows.filter((r) => r.due <= now).slice(0, 20);
    return (
      <SymbolDrill
        cards={due.map((r) => ({ id: r.id, meaning: r.meaning, strokes: r.strokes ?? [] }))}
        bank={rows.map((r) => ({ id: r.id, meaning: r.meaning, strokes: r.strokes ?? [] }))}
        total={rows.length}
      />
    );
  }
  if (id === "photo-review") return <PhotoReview segments={SEGMENTS} />;

  const decks = await decksFor(user.id, user.profile.role === "admin");
  if (id === "read-back") return <ReadBack segments={SEGMENTS.slice(0, 2)} decks={decks} />;
  if (id === "growing-segments") return <GrowingSegments segments={SEGMENTS} decks={decks} />;
  return <NotesVsMemory memory={SEGMENTS[1]!} notes={SEGMENTS[2]!} decks={decks} />;
}

