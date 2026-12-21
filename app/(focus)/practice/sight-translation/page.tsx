import { getTranslations } from "next-intl/server";
import { ScenarioPicker } from "@/components/drills/scenario-picker";
import { withUser } from "@/db";
import { decksFor, requireDrill } from "@/lib/drills/guard";
import { listScenarios } from "@/lib/drills/scenarios";
import { unlockedLevel } from "@/lib/progress";
import { SightTranslation } from "./sight-translation";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("sight-translation") };
}

export default async function SightTranslationPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const user = await requireDrill("sight-translation");
  const t = await getTranslations();
  const { s } = await searchParams;
  const forms = await withUser(user.id, (tx) => listScenarios(tx, "sight_translation", unlockedLevel(user.profile)));
  const form = forms.find((f) => f.id === s);
  if (!form) {
    return (
      <ScenarioPicker
        title={t("drillNames.sight-translation")}
        intro={t("drills.sight.intro")}
        scenarios={forms}
        hrefFor={(f) => `/practice/sight-translation?s=${f.id}`}
      />
    );
  }
  const decks = await decksFor(user.id, user.profile.role === "admin");
  return <SightTranslation forms={[form]} decks={decks} />;
}
