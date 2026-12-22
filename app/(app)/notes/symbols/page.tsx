import { desc, eq } from "drizzle-orm";
import { PenLine, Shapes, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { deleteSymbol } from "@/app/actions/notes";
import { EmptyState } from "@/components/empty-state";
import { SymbolGlyph } from "@/components/notepad/symbol-glyph";
import { Button, buttonVariants } from "@/components/ui/button";
import { withUser } from "@/db";
import { symbols } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("symbols");
  return { title: t("title") };
}

export default async function SymbolsPage() {
  const user = await requireUser();
  const t = await getTranslations("symbols");
  const rows = await withUser(user.id, (tx) =>
    tx.select().from(symbols).where(eq(symbols.userId, user.id)).orderBy(desc(symbols.createdAt)),
  );
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">{t("title")}</h1>
          <p className="font-semibold text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/notes/pad?tool=select" className={buttonVariants({ variant: "secondary" })}>
            <PenLine className="size-4" aria-hidden /> {t("drawNew")}
          </Link>
          {rows.length > 0 && (
            <Link href="/notes/exercises/symbol-drill" className={buttonVariants()}>
              <Shapes className="size-4" aria-hidden /> {t("practise")}
            </Link>
          )}
        </div>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Shapes} title={t("empty")} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="symbol-list">
          {rows.map((s) => (
            <li key={s.id} className="tile flex flex-col items-center gap-2 p-3 text-center">
              <SymbolGlyph strokes={s.strokes ?? []} label={s.meaning} />
              <span className="font-black" data-testid="symbol-meaning">{s.meaning}</span>
              {s.example && <span className="text-xs font-semibold text-muted-foreground">{s.example}</span>}
              <form action={deleteSymbol}>
                <input type="hidden" name="id" value={s.id} />
                <Button type="submit" variant="ghost" size="sm" aria-label={t("delete", { meaning: s.meaning })}>
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
