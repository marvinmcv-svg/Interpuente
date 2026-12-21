import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { setLanguage, setTheme, updateName } from "@/app/actions/settings";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireUser } from "@/lib/auth";
import { isThemePref, THEME_COOKIE } from "@/lib/theme";
import { cn } from "@/lib/utils";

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
  const locale = await getLocale();
  const themeCookie = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isThemePref(themeCookie) ? themeCookie : "system";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-black">{t("title")}</h1>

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
        <SignOutButton label={t("signOut")} />
      </section>

      <section className="tile flex flex-col gap-2 p-5">
        <h2 className="text-lg font-black">{t("about")}</h2>
        <p className="text-sm font-semibold text-muted-foreground">{t("notACourse")}</p>
      </section>
    </div>
  );
}
