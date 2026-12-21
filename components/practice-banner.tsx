import { MicOff } from "lucide-react";
import { useTranslations } from "next-intl";

/** Required on every screen that uses the microphone (master prompt, rule 6). */
export function PracticeBanner() {
  const t = useTranslations("app");
  return (
    <div
      role="note"
      data-testid="practice-banner"
      className="flex items-center justify-center gap-2 bg-streak px-4 py-2 text-center text-sm font-extrabold text-[#3d2400]"
    >
      <MicOff className="size-4 shrink-0" aria-hidden />
      {t("practiceOnly")}
    </div>
  );
}
