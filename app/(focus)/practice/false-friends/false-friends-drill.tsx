"use client";

import { useTranslations } from "next-intl";
import { answerFalseFriend } from "@/app/actions/drills";
import { McqRunner } from "@/components/drills/mcq-runner";
import { markSpans } from "@/lib/drills/text";

type Item = { id: string; language: "en" | "es"; sentence: string; cognate: string; options: string[] };

export function FalseFriendsDrill({ items, locale }: { items: Item[]; locale: "en" | "es" }) {
  const t = useTranslations("drills");
  const tn = useTranslations("drillNames");
  return (
    <McqRunner
      title={tn("false-friends")}
      questions={items.map((item) => ({
        id: item.id,
        prompt: (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-black uppercase tracking-wide text-streak-text">{t("falseFriends.prompt")}</p>
            <p className="text-2xl font-black leading-snug" lang={item.language}>
              {markSpans(item.sentence, [{ text: item.cognate, kind: "cognate" }]).map((p, i) =>
                p.kind ? (
                  <mark key={i} className="rounded bg-streak/25 px-1 text-inherit underline decoration-streak decoration-wavy underline-offset-4">
                    {p.text}
                  </mark>
                ) : (
                  <span key={i}>{p.text}</span>
                ),
              )}
            </p>
          </div>
        ),
        options: item.options.map((label, i) => ({ value: String(i), label, lang: item.language === "es" ? "en" : "es" })),
      }))}
      check={async (q, value) => {
        const res = await answerFalseFriend({ itemId: q.id, choice: Number(value) });
        if (!res.ok) return null;
        return { correct: res.correct, correctValue: String(res.answerIndex), explanation: res.explanation[locale], xp: res.xp };
      }}
    />
  );
}
