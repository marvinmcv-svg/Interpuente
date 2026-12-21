import { getLocale, getTranslations } from "next-intl/server";
import { withUser } from "@/db";
import { requireDrill } from "@/lib/drills/guard";
import { ethicsQuestions } from "@/lib/drills/ethics";
import { EthicsDrill } from "./ethics-drill";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("ethics") };
}

export default async function EthicsPage() {
  const user = await requireDrill("ethics");
  const locale = (await getLocale()) as "en" | "es";
  const questions = await withUser(user.id, (tx) => ethicsQuestions(tx));
  return <EthicsDrill questions={questions} locale={locale} />;
}
