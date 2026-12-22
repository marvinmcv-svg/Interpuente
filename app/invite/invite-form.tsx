"use client";

import { MailX } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { acceptInvite, type AcceptState } from "@/app/actions/invite";
import { LanguageSwitch } from "@/components/language-switch";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/i18n/config";

export function InviteForm({ token, locale }: { token: string; locale: Locale }) {
  const t = useTranslations("invite");
  const [state, action, pending] = useActionState<AcceptState, FormData>(acceptInvite, { status: "idle" });
  const [name, setName] = useState("");

  if (state.status === "error" && state.code === "link") {
    return (
      <div role="alert" className="tile flex flex-col items-center gap-4 p-6 text-center">
        <MailX className="size-14 text-muted-foreground" aria-hidden />
        <h1 className="text-2xl font-black">{t("expiredTitle")}</h1>
        <p className="font-semibold text-muted-foreground">{t("expiredBody")}</p>
        <Link href="/login" className={buttonVariants({ size: "lg" })}>
          {t("getNew")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-black">{t("title")}</h1>
        <p className="font-semibold text-muted-foreground">{t("subtitle")}</p>
      </div>
      <LanguageSwitch current={locale} />
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="token" value={token} />
        <input type="hidden" name="language" value={locale} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">{t("name")}</Label>
          <Input
            id="name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={80}
            required
            aria-invalid={state.status === "error" || undefined}
            aria-describedby={state.status === "error" ? "name-error" : undefined}
          />
          {state.status === "error" && (
            <p id="name-error" className="text-sm font-bold text-destructive">
              {t("nameError")}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("accepting") : t("accept")}
        </Button>
      </form>
      <p className="text-center text-sm font-semibold text-muted-foreground">{t("note")}</p>
    </div>
  );
}
