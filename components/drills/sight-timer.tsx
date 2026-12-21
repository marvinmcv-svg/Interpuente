"use client";

import { Timer } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Suggested time: about 2.5 words per second of reading aloud, plus 15 s to scan. */
export function sightSeconds(text: string) {
  return Math.round(15 + text.split(/\s+/).filter(Boolean).length / 2.5);
}

/** Counts down the suggested time. Going over is allowed; it just turns red. */
export function SightTimer({ seconds }: { seconds: number }) {
  const t = useTranslations("drills.sight");
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, []);
  const over = left < 0;
  const abs = Math.abs(left);
  return (
    <span
      role="timer"
      aria-label={over ? t("over", { seconds: abs }) : t("left", { seconds: abs })}
      className={cn("inline-flex items-center gap-1 rounded-xl px-3 py-1 font-black tabular-nums", over ? "bg-destructive-soft text-destructive" : "bg-muted")}
    >
      <Timer className="size-5" aria-hidden />
      {over ? "+" : ""}
      {Math.floor(abs / 60)}:{String(abs % 60).padStart(2, "0")}
    </span>
  );
}
