import { asc, eq } from "drizzle-orm";
import { ArrowLeft, Layers, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { removeTermFromDeck } from "@/app/actions/decks";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { deckTerms, decks, terms } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const user = await requireUser();
  const t = await getTranslations();
  const data = await withUser(user.id, async (tx) => {
    const [deck] = await tx.select().from(decks).where(eq(decks.id, id));
    if (!deck) return null;
    const rows = await tx
      .select({ id: terms.id, english: terms.english, spanish: terms.spanish, isFalseCognate: terms.isFalseCognate, isAbbreviation: terms.isAbbreviation })
      .from(deckTerms)
      .innerJoin(terms, eq(terms.id, deckTerms.termId))
      .where(eq(deckTerms.deckId, id))
      .orderBy(asc(terms.english));
    return { deck, rows };
  });
  if (!data) notFound();
  const { deck, rows } = data;
  const canEdit = deck.ownerId === user.id || (deck.ownerId === null && user.profile.role === "admin");
  const name = deck.isPersonal ? t("decks.personal") : deck.name;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/decks" className="inline-flex w-fit items-center gap-1 text-sm font-extrabold uppercase tracking-wide text-secondary">
        <ArrowLeft className="size-4" aria-hidden /> {t("decks.back")}
      </Link>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">{name}</h1>
          <p className="font-semibold text-muted-foreground">{t("decks.terms", { count: rows.length })}</p>
        </div>
        {rows.length > 0 && (
          <Link href={`/review?deck=${deck.id}`} className={buttonVariants({ variant: "secondary" })}>
            {t("decks.study")}
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Layers} title={t("decks.empty")}>
          {canEdit && (
            <Link href="/glossary" className={buttonVariants({ variant: "secondary" })}>
              {t("offline.glossary")}
            </Link>
          )}
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2" data-testid="deck-terms">
          {rows.map((r) => (
            <li key={r.id} className="tile flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="font-black" lang="en">{r.english}</p>
                <p className="font-bold text-secondary" lang="es">{r.spanish}</p>
                <div className="mt-1 flex gap-1.5">
                  {r.isFalseCognate && <Badge variant="warning">{t("glossary.falseCognate")}</Badge>}
                  {r.isAbbreviation && <Badge variant="secondary">{t("glossary.abbreviation")}</Badge>}
                </div>
              </div>
              {canEdit && (
                <form action={removeTermFromDeck}>
                  <input type="hidden" name="deckId" value={deck.id} />
                  <input type="hidden" name="termId" value={r.id} />
                  <Button type="submit" variant="outline" size="icon-sm" aria-label={t("decks.removeLabel", { term: r.english })}>
                    <Trash2 aria-hidden />
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
