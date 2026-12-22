import { Captions, ChevronRight, GraduationCap, Layers, NotebookTabs, Shapes, Shield } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { setLanguage, setTheme, updateName } from "@/app/actions/settings";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireUser } from "@/lib/auth";
import { learnerStats } from "@/lib/learner-stats";
import { isThemePref, THEME_COOKIE } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { PasswordForm } from "./password-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

function Choice({ name, value, current, label }: { name: string; value: string; current: string; label: string }) {
  const active = value === current;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      aria-pressed={active}
      className={cn(
        "press h-12 flex-1 rounded-2xl border-2 border-border bg-card px-3 text-sm font-extrabold uppercase tracking-wide [--press-shadow:var(--border)]",
        active && "border-secondary bg-secondary-soft text-secondary-shadow [--press-shadow:var(--secondary)] dark:text-secondary",
      )}
    >
      {label}
    </button>
  );
}

export default async function SettingsPage() {
  const user = await requireUser();
  const t = await getTranslations("settings");
  const tn = await getTranslations("nav");
  const locale = await getLocale();
  const format = await getFormatter();
  const { quota } = await learnerStats(user.id, user.profile.timeZone);
  const usd = (n: number) => format.number(n, { style: "currency", currency: "USD" });
  const pct = quota.capUsd ? Math.min(100, Math.round((100 * quota.spentUsd) / quota.capUsd)) : 0;
  const themeCookie = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isThemePref(themeCookie) ? themeCookie : "system";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-black">{t("title")}</h1>

      {/* Shortcuts to pages that are not in the phone tab bar. */}
      <nav aria-label={t("more")} className="tile flex flex-col divide-y-2 divide-border">
        {[
          { href: "/exam", icon: GraduationCap, label: tn("exam") },
          { href: "/decks", icon: Layers, label: tn("decks") },
          { href: "/notes/notebook", icon: NotebookTabs, label: tn("notebook") },
          { href: "/notes/symbols", icon: Shapes, label: tn("symbols") },
          { href: "/captions/sessions", icon: Captions, label: tn("captionSessions") },
          ...(user.profile.role === "admin" ? [{ href: "/admin", icon: Shield, label: tn("admin") }] : []),
        ].map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href} className="flex items-center gap-3 p-4 font-black outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/40">
            <Icon className="size-5 text-secondary" aria-hidden />
            <span className="flex-1">{label}</span>
            <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </nav>

      <section className="tile flex flex-col gap-3 p-5">
        <h2 className="text-lg font-black">{t("language")}</h2>
        <form action={setLanguage} className="flex gap-3">
          <Choice name="language" value="en" current={locale} label="English" />
          <Choice name="language" value="es" current={locale} label="Español" />
        </form>
      </section>

      <section className="tile flex flex-col gap-3 p-5">
        <h2 className="text-lg font-black">{t("theme")}</h2>
        <form action={setTheme} className="flex gap-3">
          <Choice name="theme" value="system" current={theme} label={t("themeSystem")} />
          <Choice name="theme" value="light" current={theme} label={t("themeLight")} />
          <Choice name="theme" value="dark" current={theme} label={t("themeDark")} />
        </form>
      </section>

      <section className="tile flex flex-col gap-4 p-5">
        <h2 className="text-lg font-black">{t("account")}</h2>
        {user.email && <p className="font-semibold text-muted-foreground">{t("signedInAs", { email: user.email })}</p>}
        <form action={updateName} className="flex flex-col gap-2">
          <Label htmlFor="name">{t("name")}</Label>
          <div className="flex gap-2">
            <Input id="name" name="name" defaultValue={user.profile.name ?? ""} maxLength={80} required />
            <Button type="submit" variant="secondary">
              {t("save")}
            </Button>
          </div>
        </form>
        <PasswordForm email={user.email ?? ""} />
        <SignOutButton label={t("signOut")} />
      </section>

      <section className="tile flex flex-col gap-3 p-5" aria-labelledby="ai-usage" data-testid="ai-usage">
        <h2 id="ai-usage" className="text-lg font-black">{t("aiUsage")}</h2>
        {quota.capUsd === null ? (
          <p className="text-sm font-semibold text-muted-foreground">{t("aiNoCap", { spent: usd(quota.spentUsd) })}</p>
        ) : (
          <>
            <p className="font-bold">{t("aiSpent", { spent: usd(quota.spentUsd), cap: usd(quota.capUsd) })}</p>
            <div
              role="progressbar"
              aria-label={t("aiUsage")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className="h-3 overflow-hidden rounded-full bg-muted"
            >
              <div className={cn("h-full rounded-full", quota.reached ? "bg-destructive" : "bg-secondary")} style={{ width: `${Math.max(2, pct)}%` }} />
            </div>
            <p className="text-sm font-semibold text-muted-foreground">
              {t(quota.reached ? "aiReached" : "aiResets", {
                date: format.dateTime(quota.resetsAt, { month: "long", day: "numeric", timeZone: "UTC" }),
              })}
            </p>
          </>
        )}
      </section>

      <section className="tile flex flex-col gap-2 p-5">
        <h2 className="text-lg font-black">{t("about")}</h2>
        <p className="text-sm font-semibold text-muted-foreground">{t("notACourse")}</p>
      </section>
    </div>
  );
}
