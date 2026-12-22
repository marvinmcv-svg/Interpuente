import { SearchX } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";

/** Missing deck, lesson, session…: keeps the navigation around it. */
export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
      <SearchX className="size-16 text-muted-foreground" aria-hidden />
      <h1 className="text-3xl font-black">{t("notFound")}</h1>
      <p className="font-semibold text-muted-foreground">{t("notFoundBody")}</p>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        {t("home")}
      </Link>
    </div>
  );
}
