import { WifiOff } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-static";

export default async function OfflinePage() {
  const t = await getTranslations("offline");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
      <WifiOff className="size-16 text-muted-foreground" aria-hidden />
      <h1 className="text-3xl font-black">{t("title")}</h1>
      <p className="font-semibold text-muted-foreground">{t("body")}</p>
      <Link href="/glossary" className={buttonVariants({ size: "lg" })}>
        {t("glossary")}
      </Link>
    </main>
  );
}
