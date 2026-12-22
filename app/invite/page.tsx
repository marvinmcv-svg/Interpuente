import type { Metadata } from "next";
import { MailX } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import { getSessionUser } from "@/lib/auth";
import { InviteForm } from "./invite-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("invite");
  // The address holds a one-time token: never send it on in the referrer.
  return { title: t("title"), referrer: "strict-origin", robots: { index: false } };
}

/** Where invitation emails land. Opening the page doesn't use the invitation; the button does. */
export default async function InvitePage({ searchParams }: { searchParams: Promise<{ token_hash?: string }> }) {
  if (await getSessionUser()) redirect("/");
  const { token_hash: token } = await searchParams;
  const t = await getTranslations();
  const locale = (await getLocale()) as Locale;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <BrandMark />
        <p className="font-bold text-muted-foreground">{t("app.tagline")}</p>
      </div>
      {token ? (
        <InviteForm token={token} locale={locale} />
      ) : (
        <div className="tile flex flex-col items-center gap-4 p-6 text-center">
          <MailX className="size-14 text-muted-foreground" aria-hidden />
          <h1 className="text-2xl font-black">{t("invite.expiredTitle")}</h1>
          <p className="font-semibold text-muted-foreground">{t("invite.expiredBody")}</p>
          <Link href="/login" className={buttonVariants({ size: "lg" })}>
            {t("invite.getNew")}
          </Link>
        </div>
      )}
    </main>
  );
}
