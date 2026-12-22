import { eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { withUser } from "@/db";
import { examChecklist } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { CHECKLIST_ITEMS } from "@/lib/exam-rules";
import { Checklist } from "./checklist";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("exam.checklist");
  return { title: t("title") };
}

export default async function ChecklistPage() {
  const user = await requireUser();
  const t = await getTranslations("exam");
  const rows = await withUser(user.id, (tx) =>
    tx.select({ item: examChecklist.item }).from(examChecklist).where(eq(examChecklist.userId, user.id)),
  );
  const checked = rows.map((r) => r.item).filter((i) => (CHECKLIST_ITEMS as readonly string[]).includes(i));
  return (
    <div className="flex flex-col gap-5">
      <Link href="/exam" className="inline-flex items-center gap-1 text-sm font-extrabold text-secondary">
        <ArrowLeft className="size-4" aria-hidden /> {t("back")}
      </Link>
      <header>
        <h1 className="text-3xl font-black">{t("checklist.title")}</h1>
        <p className="font-semibold text-muted-foreground">{t("checklist.subtitle")}</p>
      </header>
      <p className="flex items-start gap-2 rounded-2xl border-2 border-streak bg-streak/15 p-4 text-sm font-bold" role="note" data-testid="requirements-note">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          {t("checklist.changeNote")}{" "}
          <a
            href="https://www.certifiedmedicalinterpreters.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 underline underline-offset-2"
          >
            certifiedmedicalinterpreters.org <ExternalLink className="size-3" aria-hidden />
          </a>
        </span>
      </p>
      <Checklist initial={checked} />
      <p className="flex items-start gap-2 rounded-2xl bg-muted p-4 text-sm font-semibold" role="note">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {t("notACourse")}
      </p>
    </div>
  );
}
