import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand";
import { LanguageSwitch } from "@/components/language-switch";
import type { Locale } from "@/i18n/config";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("login");
  return { title: t("title") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (await getSessionUser()) redirect("/");
  const { next, error } = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <BrandMark />
        <p className="font-bold text-muted-foreground">{t("app.tagline")}</p>
      </div>
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-black">{t("login.title")}</h1>
        <p className="text-muted-foreground">{t("login.subtitle")}</p>
      </div>
      <LanguageSwitch current={locale} />
      <LoginForm next={safeNext(next)} linkError={error === "link"} emailLinks={process.env.EMAIL_LINKS !== "off"} />
    </main>
  );
}
