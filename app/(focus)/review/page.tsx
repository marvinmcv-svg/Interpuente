import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { buildSession } from "@/lib/flashcards";
import { ReviewSession } from "./review-session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("review");
  return { title: t("title") };
}

export const dynamic = "force-dynamic";

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ deck?: string }> }) {
  const user = await requireUser();
  const { deck } = await searchParams;
  const deckId = deck && z.string().uuid().safeParse(deck).success ? deck : null;
  const cards = await withUser(user.id, (tx) => buildSession(tx, user.id, { deckId }));
  return <ReviewSession cards={cards} />;
}
