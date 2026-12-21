import { and, eq, isNotNull, lte } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { withUser } from "@/db";
import { terms } from "@/db/schema";
import { decksFor, requireDrill } from "@/lib/drills/guard";
import { unlockedLevel } from "@/lib/progress";
import { Shadowing } from "./shadowing";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("shadowing") };
}

export const dynamic = "force-dynamic";

export default async function ShadowingPage() {
  const user = await requireDrill("shadowing");
  const level = unlockedLevel(user.profile);
  const rows = await withUser(user.id, (tx) =>
    tx
      .select({ id: terms.id, exampleEn: terms.exampleEn, exampleEs: terms.exampleEs })
      .from(terms)
      .where(and(eq(terms.status, "published"), lte(terms.level, Math.max(level, 2)), isNotNull(terms.exampleEn), isNotNull(terms.exampleEs))),
  );
  // Alternate languages so both get practice.
  const items = rows
    .sort(() => Math.random() - 0.5)
    .slice(0, 4)
    .map((r, i) => {
      const lang = i % 2 === 0 ? ("en" as const) : ("es" as const);
      return { key: `example:${r.id}:${lang}`, text: (lang === "en" ? r.exampleEn : r.exampleEs) ?? "", lang };
    });
  const decks = await decksFor(user.id, user.profile.role === "admin");
  return <Shadowing items={items} decks={decks} />;
}
