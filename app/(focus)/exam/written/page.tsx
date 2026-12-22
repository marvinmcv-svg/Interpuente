import { Clock, FileText, ListChecks, Target } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { startWrittenMock } from "@/app/actions/exam";
import { DrillFrame } from "@/components/drills/drill-frame";
import { Button } from "@/components/ui/button";
import { domainQuota, WRITTEN_MINUTES, WRITTEN_PASS, WRITTEN_QUESTIONS } from "@/lib/exam";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exam.written");
  return { title: t("title") };
}

export default async function WrittenIntroPage() {
  const t = await getTranslations("exam");
  const quota = domainQuota();
  const rules = [
    { icon: ListChecks, text: t("written.ruleQuestions", { questions: WRITTEN_QUESTIONS }) },
    { icon: Clock, text: t("written.ruleTime", { minutes: WRITTEN_MINUTES }) },
    { icon: Target, text: t("written.rulePass", { pass: WRITTEN_PASS }) },
    { icon: FileText, text: t("written.ruleEnglish") },
  ];
  return (
    <DrillFrame title={t("written.title")} mic={false} closeHref="/exam">
      <div className="flex flex-1 flex-col gap-6 py-8">
        <h1 className="text-3xl font-black">{t("written.title")}</h1>
        <ul className="flex flex-col gap-3">
          {rules.map(({ icon: Icon, text }) => (
            <li key={text} className="tile flex items-center gap-3 p-4 font-bold">
              <Icon className="size-6 shrink-0 text-secondary" aria-hidden /> {text}
            </li>
          ))}
        </ul>
        <section className="tile p-4" aria-labelledby="domain-weights">
          <h2 id="domain-weights" className="mb-2 font-black">{t("written.domainsTitle")}</h2>
          <ul className="flex flex-col gap-1 text-sm font-semibold">
            {(Object.keys(quota) as (keyof typeof quota)[]).map((d) => (
              <li key={d} className="flex justify-between gap-3">
                <span>{t(`domains.${d}`)}</span>
                <span className="tabular-nums">{t("written.questionsCount", { n: quota[d] })}</span>
              </li>
            ))}
          </ul>
        </section>
        <p className="text-sm font-semibold text-muted-foreground">{t("written.resumeNote")}</p>
        <form action={startWrittenMock} className="mt-auto pb-6">
          <Button type="submit" size="lg" className="w-full" data-testid="start-written">
            {t("written.start")}
          </Button>
        </form>
      </div>
    </DrillFrame>
  );
}
