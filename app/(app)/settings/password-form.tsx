"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { setPassword, type SetPasswordState } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordForm({ email }: { email: string }) {
  const t = useTranslations("settings");
  const [state, action, pending] = useActionState<SetPasswordState, FormData>(setPassword, { status: "idle" });
  const error = state.status === "error";
  return (
    <form action={action} className="flex flex-col gap-2">
      {/* Lets password managers save the right account. */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <Label htmlFor="password">{t("password")}</Label>
      <div className="flex gap-2">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={72}
          required
          aria-invalid={error || undefined}
          aria-describedby="password-help"
        />
        <Button type="submit" variant="secondary" disabled={pending}>
          {t("save")}
        </Button>
      </div>
      <p id="password-help" className="text-sm font-semibold text-muted-foreground">
        {t("passwordHelp")}
      </p>
      <p role="status" className="text-sm font-bold">
        {state.status === "saved" && <span className="text-primary">{t("passwordSaved")}</span>}
        {error && <span className="text-destructive">{t(state.code === "short" ? "passwordShort" : "passwordFailed")}</span>}
      </p>
    </form>
  );
}
