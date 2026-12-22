"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition } from "react";
import { setChecklistItem } from "@/app/actions/exam";
import { CHECKLIST_ITEMS, type ChecklistItem } from "@/lib/exam-rules";
import { cn } from "@/lib/utils";

/** Checkable NBCMI registration requirements, saved per learner. */
export function Checklist({ initial }: { initial: string[] }) {
  const t = useTranslations("exam.checklist");
  const [, start] = useTransition();
  const [error, setError] = useState(false);
  const [checked, setChecked] = useOptimistic(new Set(initial), (cur, { item, on }: { item: ChecklistItem; on: boolean }) => {
    const next = new Set(cur);
    if (on) next.add(item);
    else next.delete(item);
    return next;
  });
  return (
    <section className="flex flex-col gap-3" aria-labelledby="checklist-progress">
      <p id="checklist-progress" className="text-sm font-black uppercase tracking-wide text-muted-foreground" aria-live="polite" data-testid="checklist-progress">
        {t("progress", { done: checked.size, total: CHECKLIST_ITEMS.length })}
      </p>
      {error && (
        <p role="alert" className="font-bold text-destructive">
          {t("saveError")}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {CHECKLIST_ITEMS.map((item) => {
          const on = checked.has(item);
          return (
            <li key={item}>
              <label
                className={cn(
                  "tile flex cursor-pointer items-start gap-4 p-4 outline-none has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/40",
                  on && "border-primary bg-primary-soft",
                )}
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={on}
                  data-testid={`check-${item}`}
                  onChange={(e) => {
                    const value = e.target.checked;
                    start(async () => {
                      setChecked({ item, on: value });
                      // On failure the optimistic tick falls back to what is saved.
                      const ok = await setChecklistItem({ item, checked: value }).then(() => true, () => false);
                      setError(!ok);
                    });
                  }}
                />
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-border-strong bg-card",
                    on && "border-primary bg-primary text-primary-foreground",
                  )}
                  aria-hidden
                >
                  {on && <Check className="size-5" strokeWidth={3} />}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="font-black">{t(`items.${item}.title`)}</span>
                  <span className="text-sm font-semibold text-muted-foreground">{t(`items.${item}.detail`)}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
