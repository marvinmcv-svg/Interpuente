import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
      <h1 className="text-3xl font-black">{t("notFound")}</h1>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        {t("home")}
      </Link>
    </main>
  );
}
