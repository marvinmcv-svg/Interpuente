import { getLocale, getTranslations } from "next-intl/server";
import { FALSE_FRIEND_ITEMS } from "@/content/drills";
import { requireDrill } from "@/lib/drills/guard";
import { FalseFriendsDrill } from "./false-friends-drill";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("false-friends") };
}

export default async function FalseFriendsPage() {
  await requireDrill("false-friends");
  const locale = (await getLocale()) as "en" | "es";
  // Send the questions without the answers; the server checks each choice.
  const items = [...FALSE_FRIEND_ITEMS]
    .sort(() => Math.random() - 0.5)
    .slice(0, 6)
    .map(({ id, language, sentence, cognate, options }) => ({ id, language, sentence, cognate, options }));
  return <FalseFriendsDrill items={items} locale={locale} />;
}
