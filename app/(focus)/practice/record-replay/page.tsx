import { getTranslations } from "next-intl/server";
import { ScenarioPicker } from "@/components/drills/scenario-picker";
import { withUser } from "@/db";
import { decksFor, requireDrill } from "@/lib/drills/guard";
import { listScenarios } from "@/lib/drills/scenarios";
import { unlockedLevel } from "@/lib/progress";
import { RecordReplay } from "./record-replay";

export async function generateMetadata() {
  const t = await getTranslations("drillNames");
  return { title: t("record-replay") };
}

export default async function RecordReplayPage({ searchParams }: { searchParams: Promise<{ s?: string; notes?: string }> }) {
  const user = await requireDrill("record-replay");
  const t = await getTranslations();
  const { s, notes } = await searchParams;
  const dialogues = await withUser(user.id, (tx) => listScenarios(tx, "dialogue", unlockedLevel(user.profile)));
  const scenario = dialogues.find((d) => d.id === s);
  if (!scenario) {
    return (
      <ScenarioPicker
        title={t("drillNames.record-replay")}
        intro={t("drills.recordReplay.intro")}
        scenarios={dialogues}
        hrefFor={(d) => `/practice/record-replay?s=${d.id}`}
      />
    );
  }
  const decks = await decksFor(user.id, user.profile.role === "admin");
  return <RecordReplay scenario={scenario} decks={decks} notes={notes !== "0"} />;
}
