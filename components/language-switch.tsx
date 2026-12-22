"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Locale; label: string }[] = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
];

/** Language choice for signed-out screens (signed-in users change it in Settings). */
export function LanguageSwitch({ current }: { current: Locale }) {
  const t = useTranslations("settings");
  const router = useRouter();
  return (
    <div role="group" aria-label={t("language")} className="mx-auto flex rounded-2xl border-2 border-border p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          lang={o.value}
          aria-pressed={current === o.value}
          onClick={() => {
            document.cookie = `${LOCALE_COOKIE}=${o.value}; path=/; max-age=31536000; samesite=lax`;
            router.refresh();
          }}
          className={cn(
            "min-h-11 rounded-xl px-4 text-sm font-black outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
            current === o.value ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
