"use client";

import { MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { sendMagicLink, signInWithPassword, type MagicLinkState, type PasswordState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ next, linkError, emailLinks }: { next: string; linkError: boolean; emailLinks: boolean }) {
  const t = useTranslations("login");
  const [state, action, pending] = useActionState<MagicLinkState, FormData>(sendMagicLink, {
    status: "idle",
  });
  const [pwState, pwAction, pwPending] = useActionState<PasswordState, FormData>(signInWithPassword, { status: "idle" });
  const [reset, setReset] = useState(0);
  const [email, setEmail] = useState("");
  const badEmail = state.status === "error" || (pwState.status === "error" && pwState.code === "invalid_email");
  const pwError = pwState.status === "error" && pwState.code !== "invalid_email" ? pwState.code : null;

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
    <form action={pwAction} className="flex flex-col gap-4" noValidate>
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
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder={t("emailPlaceholder")}
          aria-invalid={badEmail || undefined}
          aria-describedby={badEmail ? "email-error" : undefined}
        />
        {badEmail && (
          <p id="email-error" className="text-sm font-bold text-destructive">
            {t("invalidEmail")}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">{t("password")}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={72}
          aria-invalid={pwError ? true : undefined}
          aria-describedby={pwError ? "password-error" : undefined}
        />
        {pwError && (
          <p id="password-error" role="alert" className="text-sm font-bold text-destructive">
            {t(pwError === "wrong" ? "wrongPassword" : "tryLater")}
          </p>
        )}
      </div>
      <Button type="submit" size="lg" disabled={pwPending || pending}>
        {pwPending ? t("signingIn") : t("signIn")}
      </Button>
      {emailLinks && (
        <Button
          type="submit"
          size="lg"
          variant="outline"
          disabled={pwPending || pending}
          formAction={(fd: FormData) => {
            setReset(0);
            return action(fd);
          }}
        >
          {pending ? t("sending") : t("submit")}
        </Button>
      )}
    </form>
  );
}
