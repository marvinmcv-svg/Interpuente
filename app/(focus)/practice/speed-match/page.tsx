import { and, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { withUser } from "@/db";
import { terms } from "@/db/schema";
import { requireDrill } from "@/lib/drills/guard";
import { SpeedMatch } from "./speed-match";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("speed-match") };
}

export const dynamic = "force-dynamic";

export default async function SpeedMatchPage() {
  const user = await requireDrill("speed-match");
  const pool = await withUser(user.id, (tx) =>
    tx
      .select({ id: terms.id, english: terms.english, spanish: terms.spanish })
      .from(terms)
      .where(and(eq(terms.status, "published"), eq(terms.isAbbreviation, false))),
  );
  const pairs = pool.sort(() => Math.random() - 0.5).slice(0, 10);
  return <SpeedMatch pairs={pairs} seconds={90} />;
}
