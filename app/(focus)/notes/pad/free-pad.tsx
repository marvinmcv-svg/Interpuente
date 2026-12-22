"use client";

import { Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { savePad } from "@/app/actions/notes";
import { DrillFrame } from "@/components/drills/drill-frame";
import { NotePad, type NotePadHandle } from "@/components/notepad/note-pad";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Free practice pad, with an exam-mode switch. Saved pads go to the notebook. */
export function FreePad({ exam, selectTool }: { exam: boolean; selectTool: boolean }) {
  const t = useTranslations("pad");
  const router = useRouter();
  const ref = useRef<NotePadHandle>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [dirty, setDirty] = useState(false);

  const save = async () => {
    const snap = ref.current?.snapshot();
    if (!snap) return;
    setBusy(true);
    setError(false);
    const res = await savePad({ ...snap, drillType: null, itemKey: null }).catch(() => ({ ok: false as const }));
    setBusy(false);
    if (res.ok) router.push(`/notes/notebook/${res.id}`);
    else setError(true);
  };

  return (
    <DrillFrame title={t("title")} mic={false} closeHref="/notes" wide>
      <div className="flex flex-col gap-3 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-2xl border-2 border-border p-1" role="group" aria-label={t("modeLabel")}>
            {(["practice", "exam"] as const).map((m) => (
              <Link
                key={m}
                href={m === "exam" ? "/notes/pad?mode=exam" : "/notes/pad"}
                aria-current={(m === "exam") === exam ? "page" : undefined}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-sm font-black outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                  (m === "exam") === exam ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted",
                )}
              >
                {t(`modes.${m}`)}
              </Link>
            ))}
          </div>
          <Button onClick={save} disabled={busy || !dirty} data-testid="save-pad">
            <Save className="size-4" aria-hidden /> {t("save")}
          </Button>
        </div>
        {exam && <p className="rounded-2xl bg-secondary-soft p-3 text-sm font-bold text-secondary-shadow dark:text-secondary">{t("examRules")}</p>}
        {error && (
          <p role="alert" className="font-bold text-destructive">
            {t("saveError")}
          </p>
        )}
        <NotePad ref={ref} mode={exam ? "exam" : "practice"} initialTool={selectTool ? "select" : "pen"} onDirty={() => setDirty(true)} />
      </div>
    </DrillFrame>
  );
}
