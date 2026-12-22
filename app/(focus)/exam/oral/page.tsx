import { Ear, FileText, NotebookPen, Target, Timer } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { startOralMock } from "@/app/actions/exam";
import { DrillFrame } from "@/components/drills/drill-frame";
import { Button } from "@/components/ui/button";
import { ORAL_PASS, ORAL_SIZES } from "@/lib/exam";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exam.oral");
  return { title: t("title") };
}

export default async function OralIntroPage() {
  const t = await getTranslations("exam");
  const full = ORAL_SIZES.full;
  const short = ORAL_SIZES.short;
  const rules = [
    { icon: Ear, text: t("oral.ruleConsecutive", { n: full.consecutive }) },
    { icon: FileText, text: t("oral.ruleSight", { n: full.sight }) },
    { icon: Timer, text: t("oral.ruleOnce") },
    { icon: NotebookPen, text: t("oral.rulePad") },
    { icon: Target, text: t("oral.rulePass", { pass: ORAL_PASS }) },
  ];
  return (
    <DrillFrame title={t("oral.title")} mic closeHref="/exam">
      <div className="flex flex-1 flex-col gap-6 py-8">
        <h1 className="text-3xl font-black">{t("oral.title")}</h1>
        <ul className="flex flex-col gap-3">
          {rules.map(({ icon: Icon, text }) => (
            <li key={text} className="tile flex items-center gap-3 p-4 font-bold">
              <Icon className="size-6 shrink-0 text-secondary" aria-hidden /> {text}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-3 pb-6">
          <form action={startOralMock}>
            <input type="hidden" name="variant" value="full" />
            <Button type="submit" size="lg" className="w-full" data-testid="start-oral-full">
              {t("oral.startFull")}
            </Button>
          </form>
          <form action={startOralMock} className="flex flex-col gap-1">
            <input type="hidden" name="variant" value="short" />
            <Button type="submit" size="lg" variant="outline" className="w-full" data-testid="start-oral-short">
              {t("oral.startShort")}
            </Button>
            <p className="text-center text-sm font-semibold text-muted-foreground">
              {t("oral.shortNote", { consecutive: short.consecutive, sight: short.sight })}
            </p>
          </form>
        </div>
      </div>
    </DrillFrame>
  );
}
