import { getTranslations } from "next-intl/server";
import { DOSE_ITEMS } from "@/content/drills";
import { requireDrill } from "@/lib/drills/guard";
import { CatchTheDose } from "./catch-the-dose";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("catch-the-dose") };
}

export const dynamic = "force-dynamic";

export default async function CatchTheDosePage() {
  await requireDrill("catch-the-dose");
  // Answers stay on the server; the browser gets the sentence for audio and captions.
  const items = [...DOSE_ITEMS]
    .sort(() => Math.random() - 0.5)
    .slice(0, 5)
    .map((d) => ({ id: d.id, language: d.language, text: d.text }));
  return <CatchTheDose items={items} />;
}
