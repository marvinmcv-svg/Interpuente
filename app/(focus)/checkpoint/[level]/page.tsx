import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { DrillFrame } from "@/components/drills/drill-frame";
import { buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { buildCheckpoint } from "@/lib/checkpoints";
import { decksFor } from "@/lib/drills/guard";
import { listScenarios } from "@/lib/drills/scenarios";
import { DrillCheckpoint, QuizCheckpoint } from "./checkpoint-runner";

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }) {
  const t = await getTranslations("checkpoint");
  return { title: t("title", { level: (await params).level }) };
}

export const dynamic = "force-dynamic";

export default async function CheckpointPage({ params }: { params: Promise<{ level: string }> }) {
  const user = await requireUser();
  const level = Number((await params).level);
  if (!Number.isInteger(level) || level < 1 || level > 5) notFound();
  const t = await getTranslations("checkpoint");
  const locale = (await getLocale()) as "en" | "es";

  const notice = (text: string) => (
    <DrillFrame title={t("title", { level })} mic={false} closeHref={`/levels/${level}`}>
      <p className="py-16 text-center text-lg font-bold text-muted-foreground" role="status">
        {text}
      </p>
    </DrillFrame>
  );

  if (user.profile.currentLevel !== level) {
    return notice(user.profile.currentLevel > level ? t("alreadyPassed") : t("notYet"));
  }

  const checkpoint = await withUser(user.id, (tx) => buildCheckpoint(tx, level));
  if (!checkpoint) return notice(t("notReady"));
  if (checkpoint.type === "mock") {
    return (
      <DrillFrame title={t("title", { level })} mic={false} closeHref={`/levels/${level}`}>
        <div className="flex flex-col items-center gap-6 py-16 text-center">
          <p className="text-lg font-bold text-muted-foreground">{t("mockLater")}</p>
          <Link href="/exam" className={buttonVariants({ size: "lg" })}>
            {t("openPrep")}
          </Link>
        </div>
      </DrillFrame>
    );
  }
  if (checkpoint.type === "quiz") return <QuizCheckpoint level={level} questions={checkpoint.questions} locale={locale} />;

  const decks = await decksFor(user.id, user.profile.role === "admin");
  if (checkpoint.type === "sight") {
    const forms = await withUser(user.id, (tx) => listScenarios(tx, "sight_translation", 5));
    const chosen = checkpoint.scenarioIds.map((id) => forms.find((f) => f.id === id)).filter((f) => !!f);
    return <DrillCheckpoint level={level} kind="sight" scenarios={chosen} decks={decks} />;
  }
  const dialogues = await withUser(user.id, (tx) => listScenarios(tx, "dialogue", 5));
  const dialogue = dialogues.find((d) => d.id === checkpoint.scenarioId);
  if (!dialogue) return notice(t("notReady"));
  return <DrillCheckpoint level={level} kind="dialogue" scenarios={[dialogue]} decks={decks} />;
}
