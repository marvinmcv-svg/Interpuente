import { and, eq } from "drizzle-orm";
import { Trash2 } from "lucide-react";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { deletePad } from "@/app/actions/notes";
import { DrillFrame } from "@/components/drills/drill-frame";
import { CheckPadButton } from "@/components/notepad/check-pad-button";
import { PadPlayback } from "@/components/notepad/pad-playback";
import { Button } from "@/components/ui/button";
import { withUser } from "@/db";
import { notePads } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { PAGE_STYLES, type PageStyle } from "@/lib/notes/pad-schema";

export async function generateMetadata() {
  const t = await getTranslations("notebook");
  return { title: t("title") };
}

export default async function PadReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [pad] = await withUser(user.id, (tx) =>
    tx.select().from(notePads).where(and(eq(notePads.id, id), eq(notePads.userId, user.id))),
  );
  if (!pad) notFound();
  const t = await getTranslations();
  const format = await getFormatter();
  const style: PageStyle = (PAGE_STYLES as readonly string[]).includes(pad.pageStyle) ? (pad.pageStyle as PageStyle) : "blank";
  const when = format.dateTime(pad.createdAt, { dateStyle: "medium", timeStyle: "short", timeZone: user.profile.timeZone });
  const name = pad.drillType ? t(`drillNames.${pad.drillType}`) : t("notebook.freePractice");
  return (
    <DrillFrame title={t("notebook.title")} mic={false} closeHref="/notes/notebook" wide>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black">{name}</h1>
            <p className="text-sm font-semibold text-muted-foreground">{when}</p>
          </div>
          <form action={deletePad}>
            <input type="hidden" name="id" value={pad.id} />
            <Button type="submit" variant="outline" size="sm">
              <Trash2 className="size-4" aria-hidden /> {t("notebook.delete")}
            </Button>
          </form>
        </div>
        <PadPlayback
          strokes={pad.strokes}
          pageCount={pad.pageCount}
          pageStyle={style}
          durationMs={pad.durationMs}
          audioItem={pad.itemKey}
          filename={`interpuente-notes-${pad.createdAt.toISOString().slice(0, 10)}.pdf`}
        />
        {pad.itemKey && <CheckPadButton item={pad.itemKey} strokes={pad.strokes} pageCount={pad.pageCount} pageStyle={style} />}
      </div>
    </DrillFrame>
  );
}
