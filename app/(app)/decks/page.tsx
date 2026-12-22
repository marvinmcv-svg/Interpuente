import type { Metadata } from "next";
import { Layers, Plus } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createDeck } from "@/app/actions/decks";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { listVisibleDecks, type DeckWithCount } from "@/lib/decks";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("decks");
  return { title: t("title") };
}

async function DeckRow({ deck }: { deck: DeckWithCount }) {
  const t = await getTranslations("decks");
  const name = deck.isPersonal ? t("personal") : deck.name;
  return (
    <li className="tile flex items-center gap-3 p-3">
      <Link href={`/decks/${deck.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 outline-none focus-visible:ring-4 focus-visible:ring-ring/40">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary-soft text-secondary">
          <Layers className="size-6" aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-black">{name}</span>
          <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-muted-foreground">
            {t("terms", { count: deck.termCount })}
            {deck.level && <Badge variant="outline">{t("levelTag", { level: deck.level })}</Badge>}
          </span>
        </span>
      </Link>
      {deck.termCount > 0 && (
        <Link
          href={`/review?deck=${deck.id}`}
          aria-label={t("studyLabel", { deck: name })}
          className={buttonVariants({ variant: "secondary", size: "sm" })}
        >
          {t("study")}
        </Link>
      )}
    </li>
  );
}

export default async function DecksPage() {
  const user = await requireUser();
  const t = await getTranslations("decks");
  const all = await withUser(user.id, (tx) => listVisibleDecks(tx, user.id));
  const mine = all.filter((d) => d.ownerId === user.id).sort((a, b) => Number(b.isPersonal) - Number(a.isPersonal));
  const shared = all.filter((d) => d.ownerId === null);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-black">{t("title")}</h1>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-black">{t("mine")}</h2>
        <ul className="flex flex-col gap-3">
          {mine.map((d) => (
            <DeckRow key={d.id} deck={d} />
          ))}
        </ul>
        <form action={createDeck} className="flex gap-2">
          <label htmlFor="new-deck" className="sr-only">
            {t("newDeckName")}
          </label>
          <Input id="new-deck" name="name" required maxLength={80} placeholder={t("newDeck")} />
          <Button type="submit" variant="outline" aria-label={t("create")}>
            <Plus aria-hidden />
            <span className="hidden sm:inline">{t("create")}</span>
          </Button>
        </form>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-black">{t("shared")}</h2>
        {shared.length === 0 && <EmptyState icon={Layers} title={t("sharedEmpty")} />}
        <ul className="flex flex-col gap-3">
          {shared.map((d) => (
            <DeckRow key={d.id} deck={d} />
          ))}
        </ul>
      </section>
    </div>
  );
}
