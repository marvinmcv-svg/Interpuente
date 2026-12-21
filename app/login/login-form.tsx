"use client";

import { MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { sendMagicLink, type MagicLinkState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const t = useTranslations("login");
  const [state, action, pending] = useActionState<MagicLinkState, FormData>(sendMagicLink, {
    status: "idle",
  });
  const [reset, setReset] = useState(0);

  if (state.status === "sent" && reset === 0) {
    return (
      <div className="tile flex flex-col items-center gap-4 p-6 text-center" role="status">
        <MailCheck className="size-14 text-secondary" aria-hidden />
        <h2 className="text-2xl font-black">{t("sent")}</h2>
        <p className="text-muted-foreground">{t("sentBody", { email: state.email })}</p>
        <Button variant="ghost" onClick={() => setReset(1)}>
          {t("useAnother")}
        </Button>
      </div>
    );
  }

  return (
    <form action={(fd) => { setReset(0); return action(fd); }} className="flex flex-col gap-4" noValidate>
      {linkError && (
        <p role="alert" className="rounded-2xl bg-destructive-soft p-3 text-sm font-bold text-destructive">
          {t("linkError")}
        </p>
      )}
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">{t("email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder={t("emailPlaceholder")}
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "email-error" : undefined}
        />
        {state.status === "error" && (
          <p id="email-error" className="text-sm font-bold text-destructive">
            {t("invalidEmail")}
          </p>
        )}
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? t("sending") : t("submit")}
      </Button>
    </form>
  );
}
