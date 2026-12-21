import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { listVisibleDecks, writableDecks } from "@/lib/decks";
import { GlossaryBrowser } from "./glossary-browser";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("glossary");
  return { title: t("title") };
}

export default async function GlossaryPage() {
  const user = await requireUser();
  const t = await getTranslations("glossary");
  const all = await withUser(user.id, (tx) => listVisibleDecks(tx, user.id));
  const decks = writableDecks(all, user.id, user.profile.role === "admin").map((d) => ({
    id: d.id,
    name: d.name,
    isPersonal: d.isPersonal,
  }));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-black">{t("title")}</h1>
      <GlossaryBrowser decks={decks} />
    </div>
  );
}
